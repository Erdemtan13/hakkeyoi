// Gyoji (referee), bout videos and bout duration from SumoStats (https://sumostats.com/docs), which Sumo-API does not have.
// Results are matched onto our Sumo-API bouts and stored in data/extras/<basho>.json ({bout id: {g: gyoji id, d: duration ms, v: [[url, source, rematch, title]]}})
// and data/gyoji.json ({gyoji id: {n, nj, r}}). This step is NON-FATAL: if SumoStats is unreachable or its answers do not match, the import
// logs a warning and carries on without it. Set SUMOSTATS=off to skip it.
// What is confirmed by the SumoStats docs (Results object): GET /v1/results/:id, fields basho_id, day, rikishi1_id, rikishi2_id, result,
// kimarite, duration (ms), gyoji_id, videos[{video_url,source,is_rematch,title}], expand=rikishi1,rikishi2,basho,gyoji.
// ASSUMED (not in the pasted docs): that GET /v1/results accepts basho_id and day as filters, that rikishi ids equal Sumo-API's (a shikona
// fallback is used when they do not), and the field names inside an expanded gyoji object (see pick() below).
const fs=require('fs');
const BASE=process.env.SUMOSTATS_BASE||'https://api.sumostats.com',KEY=process.env.SUMOSTATS_KEY||'',PER_RUN=+process.env.SUMOSTATS_DAYS_PER_RUN||120,LIMIT=process.env.SUMOSTATS_LIMIT||'',DELAY=+(process.env.SUMO_DELAY??250),DAY=864e5;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),rd=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}},wr=(f,o)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(o));fs.renameSync(f+'.tmp',f)};
const startDate=(y,m)=>{const fd=new Date(Date.UTC(y,m-1,1)).getUTCDay();return Date.UTC(y,m-1,1+(7-fd)%7+7)}; // 2nd Sunday, same rule as ingestion.js
const dayMs=(b,d)=>startDate(+b.slice(0,4),+b.slice(4))+(d-1)*DAY;
const pick=(o,ks)=>{for(const k of ks)if(typeof o[k]==='string'&&o[k])return o[k]};
async function get(path){for(let i=1;i<=3;i++){try{const r=await fetch(BASE+path,{headers:{'User-Agent':'hakkeyoi hourly sync (GitHub Actions)','Accept':'application/json',...(KEY?{Authorization:'Bearer '+KEY}:{})}});
 if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();await sleep(DELAY);return j}catch(e){if(i==3)throw Error(path+': '+e.message);await sleep(1500*i)}}}
async function enrich(all,A,sync,today){
 if(process.env.SUMOSTATS==='off')return;
 const by=new Map();for(const m of all){const mm=/^B(\d{6})-/.exec(m.t||''),dd=/Day (\d+)/.exec(m.r||'');if(!mm||!dd)continue;const k=mm[1]+'|'+dd[1];if(!by.has(k))by.set(k,[]);by.get(k).push(m)}
 // A basho day is fetched if never fetched, or if the last fetch was within 3 days of the bout day (clips are uploaded after the results).
 const ss=sync.ss=sync.ss||{},todo=[...by.keys()].filter(k=>{const[b,d]=k.split('|'),t=dayMs(b,+d);return t<=+today&&(!ss[k]||ss[k]<t+3*DAY)}).sort().reverse().slice(0,PER_RUN);
 if(!todo.length)return;console.log(`[sumostats] ${todo.length} basho days to fetch`);
 const GY=rd('data/gyoji.json',{}),EX={},touched=new Set();let hit=0,byName=0,miss=0,bad=0;
 for(const k of todo){const[b,d]=k.split('|');let j;
  try{j=await get(`/v1/results?basho_id=${b}&day=${d}&expand=rikishi1,rikishi2,gyoji${LIMIT?'&limit='+LIMIT:''}`)}catch(e){console.warn('[sumostats] stopped, continuing without it:',e.message);break}
  const list=(Array.isArray(j)?j:j&&(j.data||j.results||j.items))||[],mine=by.get(k),idx=new Map(),nx=new Map();
  for(const m of mine){idx.set([m.a,m.b].sort().join('|'),m);const na=(A.get(m.a)||{}).name,nb=(A.get(m.b)||{}).name;if(na&&nb)nx.set([na,nb].map(s=>s.toLowerCase()).sort().join('|'),m)}
  const ex=EX[b]||(EX[b]=rd(`data/extras/${b}.json`,{}));let h=0;
  for(const r of list){if(!r||r.result===0||r.result==null)continue; // pending bouts: never treat as a result
   let m=idx.get(['R'+r.rikishi1_id,'R'+r.rikishi2_id].sort().join('|'));
   if(!m){m=nx.get([r.rikishi1&&r.rikishi1.shikona,r.rikishi2&&r.rikishi2.shikona].map(s=>String(s||'').toLowerCase()).sort().join('|'));if(m)byName++}
   if(!m){miss++;continue}
   const e={},g=r.gyoji&&typeof r.gyoji==='object'?r.gyoji:null,gid=r.gyoji_id!=null?r.gyoji_id:g&&g.id;
   if(gid!=null){e.g=gid;if(g){const n=pick(g,['name','shikona','name_en','shikona_en']),nj=pick(g,['name_jp','shikona_jp','name_ja','shikona_ja']),rk=pick(g,['rank','rank_name','rank_en']);GY[gid]={...GY[gid],...(n&&{n}),...(nj&&{nj}),...(rk&&{r:rk})}}}
   if(Number.isFinite(r.duration)&&r.duration>0)e.d=r.duration;
   const v=(Array.isArray(r.videos)?r.videos:[]).filter(x=>x&&/^https:\/\//.test(x.video_url||'')).map(x=>[x.video_url,x.source||'',x.is_rematch?1:0,x.title||'']);
   if(!v.length&&/^https:\/\//.test(r.video_url||''))v.push([r.video_url,'',0,'']);if(v.length)e.v=v;
   if(!m.k&&r.kimarite)m.k=String(r.kimarite).toLowerCase();
   if(Object.keys(e).length)ex[m.id]=e;else delete ex[m.id];h++;hit++}
  touched.add(b);
  if(!h){bad++;console.warn(`[sumostats] ${b} day ${d}: ${list.length} results returned, none matched our ${mine.length} bouts`);if(bad>=3){console.warn('[sumostats] 3 empty days in a row: check the /v1/results filters and rikishi ids. Continuing without SumoStats.');break}continue}
  bad=0;ss[k]=+today}
 if(touched.size){fs.mkdirSync('data/extras',{recursive:true});for(const b of touched)wr(`data/extras/${b}.json`,EX[b]);wr('data/gyoji.json',GY)}
 console.log(`[sumostats] ${hit} bouts enriched (${byName} matched by name), ${miss} results without a matching bout`)}
module.exports={enrich};
