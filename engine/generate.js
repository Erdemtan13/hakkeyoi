const fs=require('fs'),{CONFIG,compute,rank}=require('./rating'),{validate}=require('./validation'),{bar}=require('./progress');
const L=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const ath=L('data/athletes.json'),tours=L('data/tournaments.json'),{ok:matches,errors}=validate(L('data/matches.json'),new Set(ath.map(a=>a.id)));
errors.forEach(e=>console.warn('[validate] flagged',e));
const dates=[...new Set(tours.map(t=>t.d))].sort(),H={},ranks={};fs.mkdirSync('timeline',{recursive:true});fs.readdirSync('timeline').forEach(f=>fs.unlinkSync('timeline/'+f));
const P=bar('Rating snapshots',dates.length);
for(const d of dates){P.tick(d);const r=rank(ath,compute(ath,matches,tours,d));ranks[d]=r;
 fs.writeFileSync(`timeline/${d}.json`,JSON.stringify({date:d,entries:r.slice(0,500).map(x=>[x.id,x.rank,x.rating])}));
 r.forEach(x=>(H[x.id]=H[x.id]||[]).push([d,x.rank,x.rating]))}
P.done();
fs.writeFileSync('timeline/index.json',JSON.stringify(dates));
const TC=Object.fromEntries(tours.map(t=>[t.id,t.cat])),LD={};[...matches].sort((a,b)=>a.d.localeCompare(b.d)).forEach(m=>{LD[m.a]=LD[m.b]=TC[m.t]});
const DV={},DD={};for(const m of matches){const v=(m.r||'').split(' · ')[0];for(const i of [m.a,m.b])if(!DD[i]||m.d>=DD[i]){DD[i]=m.d;DV[i]=v}}
const cur=ranks[dates.at(-1)],prev=ranks[dates.at(-2)]||cur,pm=Object.fromEntries(prev.map(x=>[x.id,x.rank]));
const entries=cur.map(x=>({id:x.id,name:x.name,cc:x.cc,rank:x.rank,rating:x.rating,div:LD[x.id]||'',w:x.w,l:x.l,mv:pm[x.id]-x.rank,div:DV[x.id]||'',top500:x.rank<=500,hist:H[x.id]}));
let old={};try{old=L('data/rankings.json')}catch{}const keep=(old.asOf===dates.at(-1)&&JSON.stringify(old.entries)===JSON.stringify(entries))?old.updatedAt:new Date().toISOString();
fs.writeFileSync('data/rankings.json',JSON.stringify({updatedAt:keep,asOf:dates.at(-1),demo:ath.some(a=>a.demo),provisional:true,config:CONFIG,entries}));
console.log(`Rankings OK: ${entries.length} athletes, ${dates.length} snapshots, ${errors.length} flagged records`);
