// Imports REAL sumo results from the free Sumo-API (https://www.sumo-api.com). No key needed.
// Rules from their usage page: credit them on the site (done in the footer), cache data, don't hammer the API.
// NOTE: response field names (eastId, westId, winnerId, matchNo, eastShikona, westShikona; rikishi shikonaEn, shusshin)
// follow the API as I understand it - if the first run reports "Unexpected response", the message lists what came back.
const fs=require('fs'),{validate}=require('./validation'),{bar}=require('./progress');
const BASE=process.env.SUMO_API_BASE||'https://sumo-api.com',N=+process.env.BACKFILL_BASHO||1e4,FROM=+process.env.BACKFILL_FROM||1948,PER_RUN=+process.env.BASHO_PER_RUN||6,DIVS=['Makuuchi','Juryo','Makushita','Sandanme','Jonidan','Jonokuchi'],DELAY=+(process.env.SUMO_DELAY??250);
const PHOTO=process.env.SUMO_PHOTO_BASE||'https://www.sumo.or.jp/img/sumo_data/rikishi/270x474',PROFILE=process.env.SUMO_PROFILE_URL||'https://www.sumo.or.jp/EnSumoDataRikishi/profile/{id}/';
// The photo file name (e.g. 20150034.jpg) is NOT the NSK id, so it is read from the rikishi's Japan Sumo Association profile page.
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),rd=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}};
const wr=(f,o)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(o));fs.renameSync(f+'.tmp',f)};
async function get(path){for(let i=1;i<=3;i++){try{const r=await fetch(BASE+path,{headers:{'User-Agent':'hakkeyoi hourly sync (GitHub Actions)'}});if(r.status==404)return null;if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();await sleep(DELAY);return j}catch(e){if(i==3)throw Error(path+': '+e.message);await sleep(1500*i)}}}
async function getText(url){for(let i=1;i<=3;i++){try{const r=await fetch(url,{headers:{'User-Agent':'hakkeyoi hourly sync (GitHub Actions)'}});if(r.status==404)return null;if(!r.ok)throw Error('HTTP '+r.status);const t=await r.text();await sleep(DELAY);return t}catch(e){if(i==3)throw Error(url+': '+e.message);await sleep(1500*i)}}}
const {countryOf:cc}=require('./countries'); // shusshin (birthplace text) -> ISO country code; unrecognised -> JP
const NM={1:'Hatsu',2:'Hatsu',3:'Haru',4:'Haru',5:'Natsu',6:'Natsu',7:'Nagoya',8:'Nagoya',9:'Aki',10:'Aki',11:'Kyushu',12:'Kyushu'},iso=ms=>new Date(ms).toISOString().slice(0,10);
const startDate=(y,m)=>{const fd=new Date(Date.UTC(y,m-1,1)).getUTCDay();return Date.UTC(y,m-1,1+(7-fd)%7+7)}; // 2nd Sunday
function bashos(today){const o=[];for(let y=today.getUTCFullYear();o.length<N&&y>=FROM;y--)for(const m of (y<1958?[12,11,10,9,8,7,6,5,4,3,2,1]:[11,9,7,5,3,1])){const s=startDate(y,m);if(s<=+today&&o.length<N)o.push({id:`${y}${String(m).padStart(2,'0')}`,y,m,s,old:y<1958})}return o} // before 1958 there were fewer tournaments in irregular months: every month is probed once, a 404 on day 1 ends it
async function run(){
 const today=new Date();let ath=rd('data/athletes.json',[]),ms=rd('data/matches.json',[]),ts=rd('data/tournaments.json',[]),sync=rd('data/sync.json',{bashos:{}});
 let demoReset=false;if(ath.some(a=>a.demo)){demoReset=true;fs.rmSync('data/extras',{recursive:true,force:true});fs.rmSync('data/gyoji.json',{force:true});console.log('[import] replacing demo data with real data');ath=[];ms=[];ts=[];sync={bashos:{}}}
 const live=()=>bashos(today).filter(b=>!sync.floor||b.id>=sync.floor); // sync.floor: oldest basho that has data; everything older is never requested again
 const A=new Map(ath.map(a=>[a.id,a])),seen=new Set(ms.map(m=>m.id)),T=new Map(ts.map(t=>[t.id,t])),newM=[];
 // Winning technique (kimarite) backfill: bouts imported before kimarite was stored have no `k`. Their days are requested once more
 // (tracked in sync.kchk, so days where the API has no technique, e.g. forfeits, are not re-requested every hour) and `k` is patched in.
 const MM=new Map(ms.map(m=>[m.id,m])),lack=new Set(ms.filter(m=>!m.k&&/^B\d{6}-/.test(m.t||'')).map(m=>m.t.slice(1)+'|'+((m.r||'').match(/Day (\d+)/)||[])[1])),chk=new Set(sync.kchk||[]),want=(key,d,dn)=>!dn.has(d)||(lack.has(key+'|'+d)&&!chk.has(key+'|'+d));
 // History is backfilled gradually: the 2 newest tournaments and any already-started one are always processed,
 // but at most PER_RUN never-touched older tournaments are started per run (the rest follow on later hourly runs).
 const maxD=b=>Math.min(15,Math.floor((+today-b.s)/864e5)+1),pend=b=>{let n=0;for(const div of DIVS){const dn=new Set(sync.bashos[`${b.id}-${div}`]||[]);for(let d=1;d<=maxD(b);d++)if(want(`${b.id}-${div}`,d,dn))n++}return n},touched=b=>DIVS.some(d=>sync.bashos[`${b.id}-${d}`]);
 let budget=PER_RUN,queued=0;const BL=live().filter((b,i)=>{if(!pend(b))return false;if(i<2||touched(b)||budget-->0)return true;queued++;return false});
 let pending=0;for(const b of BL)pending+=pend(b);
 if(queued)console.log(`[import] ${queued} older tournaments queued for later runs (${PER_RUN} new per run)`);
 console.log(`[import] ${BL.length} tournaments x ${DIVS.length} divisions - ${pending} requests to make`);const P=bar('Fetching bouts',pending);
 for(const b of BL){const maxDay=Math.min(15,Math.floor((+today-b.s)/864e5)+1);
  for(const div of DIVS){const key=`${b.id}-${div}`,done=new Set(sync.bashos[key]||[]);
   for(let day=1;day<=maxDay;day++){if(!want(key,day,done))continue;
    const j=await get(`/api/basho/${b.id}/torikumi/${div}/${day}`),list=j&&(Array.isArray(j)?j:j.torikumi);P.tick(`${b.id} ${div} day ${day}`);
    if(!list||!list.length){if(j&&!list&&!('startDate' in j||'date' in j||'location' in j))throw Error(`Unexpected response for ${key} day ${day}; keys: ${Object.keys(j)}`); // a basho record without bouts = cancelled/not held (e.g. 202005): treated as empty
     if(+today-b.s>40*864e5){for(let d=day;d<=15;d++)done.add(d);break} // finished basho with no data from this day on: remember, stop asking
     if(day==1)console.warn('[import] no data returned for',key);continue}
    let complete=list.length>0;
    for(const x of list){if(!x.winnerId||!x.eastId||!x.westId){complete=false;continue}
     const id=`${key}-${day}-${x.matchNo}`;if(seen.has(id)){const o=MM.get(id);if(o&&!o.k&&x.kimarite)o.k=x.kimarite;continue}seen.add(id);
     const e='R'+x.eastId,w='R'+x.westId,ew=x.winnerId==x.eastId;
     for(const [i,n] of [[e,x.eastShikona],[w,x.westShikona]])if(!A.has(i))A.set(i,{id:i,name:n||i,cc:null,apiId:+i.slice(1)});
     newM.push({id,t:'B'+key,d:iso(b.s+(day-1)*864e5),a:e,b:w,sa:ew?1:0,sb:ew?0:1,r:`${div} · Day ${day}`,...(x.kimarite?{k:x.kimarite}:{})})}
    if(complete)done.add(day);chk.add(key+'|'+day)}
   sync.bashos[key]=[...done];
   if(newM.some(m=>m.t=='B'+key)&&!T.has('B'+key))T.set('B'+key,{id:'B'+key,name:`${NM[b.m]} Basho ${b.y} – ${div}`,d:iso(b.s),cc:'JP',cat:div,results:[]})}}
 P.done();
 // Auto-stop: walking back from the newest basho, once EMPTY_STOP (default 12) checked basho in a row have no bouts after data was found, the history has ended.
 {const stop=+process.env.EMPTY_STOP||12,has=new Set(newM.map(m=>m.t).concat(ms.map(m=>m.t))),chkd=b=>DIVS.every(d=>(sync.bashos[`${b.id}-${d}`]||[]).length>=15);let found=false,run=0,last=null;
  for(const b of bashos(today)){if(!chkd(b))break;const any=DIVS.some(d=>has.has(`B${b.id}-${d}`));if(any){found=true;run=0;last=b.id}else if(found&&++run>=stop){sync.floor=last;console.log(`[import] no data before ${last}: older tournaments are no longer requested`);break}}}
 // Sanshō (special prizes) are on the basho record, not in the bout lists. Stored as {b: basho id, t: shukun|kanto|gino, id: rikishi id}.
 // Prizes are announced on day 14-15, so an unfinished basho is re-checked every run; once it is over it is marked done in sync.prizes.
 let PR=demoReset?[]:rd('data/prizes.json',[]);const pdone=new Set(demoReset?[]:sync.prizes||[]),PZ=t=>/shukun/i.test(t)?'shukun':/kant/i.test(t)?'kanto':/gin/i.test(t)?'gino':null;
 for(const b of live()){if(pdone.has(b.id))continue;
  try{const j=await get('/api/basho/'+b.id);if(!j)continue;const l=j.specialPrizes||j.prizes||j.sansho;if(!Array.isArray(l))continue;
   const got=l.map(p=>({b:b.id,t:PZ(String(p.type||p.name||p.prize||'')),id:'R'+(p.rikishiId||p.rikishi_id)})).filter(p=>p.t&&/^R\d+$/.test(p.id)&&A.has(p.id));
   PR=PR.filter(p=>p.b!==b.id).concat(got);if(+today>=b.s+16*864e5)pdone.add(b.id)}catch(e){console.warn('[import] prizes failed for',b.id,e.message)}}
 const need=[...A.values()].filter(a=>a.apiId&&(!a.cc||a.cc==='XX'||a.jp===undefined||a.heya===undefined||a.ht===undefined||a.cv!==4||a.pic===undefined)),R=bar('Rikishi details',need.length);
 for(const a of need){R.tick(a.name);try{const j=await get('/api/rikishi/'+a.apiId);a.cc=cc(j&&j.shusshin);a.cv=4;a.sh=(j&&j.shusshin)||''; // sh = shusshin (birthplace) exactly as Sumo-API gives it, shown on the profile; cv = country-detection version: raise it to re-check every rikishi once
  if(j&&j.shikonaEn)a.name=j.shikonaEn;a.jp=(j&&j.shikonaJp)||'';a.heya=(j&&j.heya)||''; // heya = stable (training house) the rikishi belongs to
  a.ht=Math.round(+(j&&j.height))||0;a.wt=Math.round(+(j&&j.weight))||0; // height cm, weight kg; 0 = not known
  a.retired=!!(j&&j.intai); // intai = retirement date in Sumo-API; generate.js also has a fallback rule
  if(j&&j.nskId)a.nsk=j.nskId;else{a.pic='';delete a.photo}}catch(e){a.cc='XX';console.warn('[import] rikishi detail failed:',e.message)}
  if(a.nsk&&a.pic===undefined){try{const h=await getText(PROFILE.replace('{id}',a.nsk)),m=h&&(h.match(/sumo_data\/rikishi\/270x474\/(\d+)\.jpg/)||h.match(/sumo_data\/rikishi\/\d+x\d+\/(\d{8})\.jpg/));a.pic=m?m[1]:'';if(m)a.photo=`${PHOTO}/${m[1]}.jpg`;else delete a.photo}catch(e){console.warn('[import] photo lookup failed:',e.message)}}}
 R.done();
 const OV=rd('data/country-overrides.json',{});for(const a of A.values())if(OV[a.id])a.cc=OV[a.id]; // manual flag fixes, e.g. {"R123":"JP"}; applied on every import, so they survive re-checks
 const {ok,errors}=validate(newM,new Set(A.keys()),new Set(ms.map(m=>m.id)));errors.forEach(e=>console.warn('[import] rejected',e));
 const all=[...ms,...ok];if(!all.length)throw Error('No bouts imported - keeping previous data');
 await require('./sumostats').enrich(all,A,sync,today).catch(e=>console.warn('[sumostats] skipped:',e.message)); // gyoji, videos, duration (never fatal)
 for(const [id,t] of [...T]){const tm=all.filter(m=>m.t==id);if(!tm.length){T.delete(id);continue}
  const rec={};for(const m of tm){const [w,l]=m.sa>m.sb?[m.a,m.b]:[m.b,m.a];(rec[w]=rec[w]||{w:0,l:0}).w++;(rec[l]=rec[l]||{w:0,l:0}).l++}
  t.d=tm.reduce((x,m)=>m.d>x?m.d:x,'');t.n=Object.keys(rec).length;
  t.results=(sync.bashos[id.slice(1)]||[]).length>=15?Object.entries(rec).map(([i,r])=>({id:i,...r,p:1+Object.values(rec).filter(o=>o.w>r.w).length})).sort((a,b)=>a.p-b.p||a.id.localeCompare(b.id)):[]}
 wr('data/prizes.json',PR.sort((x,y)=>y.b.localeCompare(x.b)||x.t.localeCompare(y.t)||x.id.localeCompare(y.id)));sync.prizes=[...pdone];wr('data/matches.json',all);wr('data/athletes.json',[...A.values()]);wr('data/tournaments.json',[...T.values()].sort((a,b)=>a.d.localeCompare(b.d)));
 sync.kchk=[...chk];sync.lastSync=today.toISOString();wr('data/sync.json',sync);
 console.log(`[import] done: ${ok.length} new bouts, ${errors.length} rejected, ${A.size} rikishi, ${T.size} tournaments`)}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error('[import] FAILED, previous data kept:',e.message);process.exit(1)});
