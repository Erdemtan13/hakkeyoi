// Generates FICTIONAL demonstration data. Nothing here is a real result.
const fs=require('fs');let s=42;const R=()=>(s=(s*1664525+1013904223)%4294967296)/4294967296;
const pick=a=>a[Math.floor(R()*a.length)];
const F=['Asa','Kita','Haku','Tochi','Taka','Waka','Mina','Oki','Shin','Kyo','Dai','Ao','Ryo','Toyo','Naka'];
const A=['yama','umi','ryu','fuji','nishiki','sato','zakura','kaze','mori','nada','jima','ho'];
const CC=['JP','JP','JP','JP','JP','JP','JP','JP','MN','MN','MN','GE','BG','US','BR','UA','EG','CN','KR','HU','RU','FR','PH','TO'];
// Kanji for the fictional name parts, so the Japanese version of the site has Japanese names to show.
const JF={Asa:'朝',Kita:'北',Haku:'白',Tochi:'栃',Taka:'貴',Waka:'若',Mina:'水',Oki:'隠岐',Shin:'新',Kyo:'京',Dai:'大',Ao:'青',Ryo:'涼',Toyo:'豊',Naka:'中'};
const JA={yama:'山',umi:'海',ryu:'龍',fuji:'富士',nishiki:'錦',sato:'里',zakura:'桜',kaze:'風',mori:'森',nada:'灘',jima:'島',ho:'穂'};
const ath=[];for(let i=1;i<=600;i++){const f=pick(F),a=pick(A),n=1+Math.floor(R()*99); // same random-number order as before
 ath.push({id:'A'+String(i).padStart(4,'0'),name:f+a+' '+n,jp:JF[f]+JA[a]+' '+n,cc:pick(CC),skill:(R()+R()+R())*1.4,demo:true})}
const cats=['Honbasho','Jungyo','Exhibition'],tours=[],matches=[];let mid=1;
const RN=['Round of 64','Round of 32','Round of 16','Quarter-final','Semi-final','Final'],PL=[33,17,9,5,3,2];
for(let t=0;t<20;t++){const d=new Date(Date.UTC(2026,0,10+14*t)).toISOString().slice(0,10),tid='T'+String(t+1).padStart(3,'0');
 let pool=[...ath].sort(()=>R()-.5).slice(0,64),res={},r=0;const cat=cats[t%3==0?0:t%3==1?1:2];
 while(pool.length>1){const nx=[];for(let i=0;i<pool.length;i+=2){const a=pool[i],b=pool[i+1],aw=R()<1/(1+Math.exp(-(a.skill-b.skill)*1.6)),w=aw?a:b,l=aw?b:a,ls=Math.floor(R()*13);
  matches.push({id:'M'+String(mid++).padStart(6,'0'),t:tid,d,a:a.id,b:b.id,sa:aw?1:0,sb:aw?0:1,r:RN[r],demo:true});res[l.id]=PL[r];nx.push(w)}pool=nx;r++}
 res[pool[0].id]=1;tours.push({id:tid,name:'DEMO '+cat+' '+(t+1),d,cc:pick(CC),cat,demo:true,results:Object.entries(res).map(([id,p])=>({id,p})).sort((x,y)=>x.p-y.p)})}
// Fictional winning techniques (kimarite) for the demo bouts. Chosen from a hash of the match id, NOT from the random generator above,
// so adding them does not change any other demo data. Weights roughly follow real life (yorikiri / oshidashi are the most common).
const KM=[['yorikiri',24],['oshidashi',21],['hatakikomi',9],['tsukiotoshi',7],['uwatenage',6],['yoritaoshi',5],['kotenage',4],['shitatenage',4],['hikiotoshi',4],['tsukidashi',4],['okuridashi',3],['sukuinage',3],['katasukashi',2],['kimedashi',2],['uwatedashinage',2]],KT=KM.reduce((n,k)=>n+k[1],0);
const kimarite=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;let n=h%KT;for(const [k,w] of KM){if(n<w)return k;n-=w}};
for(const m of matches)m.k=kimarite(m.id);
// Fictional sanshō (special prizes) for the Honbasho-category demo tournaments: three prizes, each to a strong finisher, chosen by hash (random sequence untouched).
const mkPrizes=tours=>{const hs=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h},o=[];
 for(const t of tours)if(t.cat==='Honbasho'){const top=t.results.filter(r=>r.p<=9);for(const k of ['shukun','kanto','gino'])o.push({b:t.id,t:k,id:top[hs(t.id+k)%top.length].id})}return o};
// Fictional gyoji (referees) and bout durations for the demo bouts (by hash, random sequence untouched). Demo bouts have no videos.
const GJ={G1:{n:'Kimura Demo',nj:'木村デモ',r:'Tate-gyoji'},G2:{n:'Shikimori Demo',nj:'式守デモ',r:'Tate-gyoji'},G3:{n:'Kimura Sample',nj:'木村サンプル',r:'Sandanme gyoji'},G4:{n:'Shikimori Sample',nj:'式守サンプル',r:'Makushita gyoji'},G5:{n:'Kimura Test',nj:'木村テスト',r:'Jūryō gyoji'}};
const mkExtras=ms=>{const hs=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h},o={},ks=Object.keys(GJ);
 for(const m of ms){(o[m.t]=o[m.t]||{})[m.id]={g:ks[hs('g'+m.id)%ks.length],d:1500+hs('d'+m.id)%18000}}return o};
// Fictional retirements (shown as a dagger in the site): a wrestler who has not fought in any of the last RETIRE_GAP tournaments.
const RETIRE_GAP=+process.env.RETIRE_GAP||16,lastT={};for(const m of matches){const k=+m.t.slice(1)-1;for(const i of [m.a,m.b])if(!(lastT[i]>=k))lastT[i]=k}
for(const a of ath)if(lastT[a.id]!==undefined&&lastT[a.id]<tours.length-RETIRE_GAP)a.retired=true;
// Fictional stables (heya), by hash of the athlete id so the random sequence above is untouched.
const HEYA=['Isenoumi','Takasago','Kasugano','Nishikido','Oshima','Tatsunami','Hanakago','Kitanoumi','Sakaigawa','Shikoroyama','Dewanoumi','Futagoyama','Miyagino','Onoe','Shibatayama','Tokitsukaze'],hh=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return HEYA[h%HEYA.length]};
for(const a of ath)a.heya=hh(a.id);
// Fictional height (ht, cm) and weight (wt, kg), by hash of the athlete id (random sequence untouched). Height 168-198 cm, body-mass index 28-52, so heavier means taller on average.
const uh=k=>{let h=2166136261;for(const c of k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822507)>>>0;h^=h>>>13;return(h>>>0)/4294967296};
for(const a of ath){a.ht=Math.round(168+10*(uh('h1'+a.id)+uh('h2'+a.id)+uh('h3'+a.id)));a.wt=Math.round((28+12*(uh('w1'+a.id)+uh('w2'+a.id)))*(a.ht/100)**2)}
const out=ath.map(({skill,...a})=>a);
{const ex=mkExtras(matches);fs.rmSync('data/extras',{recursive:true,force:true});fs.mkdirSync('data/extras',{recursive:true});for(const t in ex)fs.writeFileSync(`data/extras/${t}.json`,JSON.stringify(ex[t]));fs.writeFileSync('data/gyoji.json',JSON.stringify(GJ))}
fs.writeFileSync('data/prizes.json',JSON.stringify(mkPrizes(tours)));fs.writeFileSync('data/athletes.json',JSON.stringify(out));fs.writeFileSync('data/matches.json',JSON.stringify(matches));fs.writeFileSync('data/tournaments.json',JSON.stringify(tours));
console.log(`Demo data: ${out.length} athletes, ${matches.length} matches, ${tours.length} tournaments`);
