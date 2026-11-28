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
// Per rikishi: division, first/last bout date, and the first/last tournament period they appeared in.
// A "period" is one basho (real data: ids like B202601-Makuuchi) or one tournament (demo data).
const demo=ath.some(a=>a.demo),pk=m=>demo||!/^B\d{6}-/.test(m.t||'')?m.t:m.t.slice(1,7);
const DV={},DD={},FB={},FP={},LP={},periods=[...new Set(matches.map(pk))].sort();
for(const m of matches){const v=m.r&&m.r.includes(' · ')?m.r.split(' · ')[0]:TC[m.t]||'',p=pk(m);
 for(const i of [m.a,m.b]){if(!DD[i]||m.d>=DD[i]){DD[i]=m.d;DV[i]=v}if(!FB[i]||m.d<FB[i])FB[i]=m.d;if(!FP[i]||p<FP[i])FP[i]=p;if(!LP[i]||p>LP[i])LP[i]=p}}
// New (🚼): first ever bout is in the most recent period (needs at least 2 periods of data to mean anything).
const isNew=i=>periods.length>1&&FP[i]===periods.at(-1);
// Retired (†): the importer marks it from Sumo-API's retirement field when available. Otherwise (real data only) a rikishi
// who fought in none of the last 6 basho is treated as retired. Demo data uses the explicit flag only.
const cutoff=!demo&&periods.length>=8?periods.at(-6):null,isRet=a=>a.retired===true||(cutoff!==null&&!!LP[a.id]&&LP[a.id]<cutoff);
const cur=ranks[dates.at(-1)],prev=ranks[dates.at(-2)]||cur,pm=Object.fromEntries(prev.map(x=>[x.id,x.rank]));
const HY=Object.fromEntries(ath.map(a=>[a.id,a.heya])),HT=Object.fromEntries(ath.map(a=>[a.id,a.ht])),WT=Object.fromEntries(ath.map(a=>[a.id,a.wt])),entries=cur.map(x=>({id:x.id,name:x.name,jp:x.jp||undefined,heya:(HY[x.id])||undefined,ht:(HT[x.id])||undefined,wt:(WT[x.id])||undefined,cc:x.cc,rank:x.rank,rating:x.rating,w:x.w,l:x.l,mv:pm[x.id]-x.rank,div:DV[x.id]||LD[x.id]||'',top500:x.rank<=500,ret:isRet(x)||undefined,nw:isNew(x.id)||undefined,first:FB[x.id],last:DD[x.id],hist:H[x.id]}));
let old={};try{old=L('data/rankings.json')}catch{}const keep=(old.asOf===dates.at(-1)&&JSON.stringify(old.entries)===JSON.stringify(entries))?old.updatedAt:new Date().toISOString();
fs.writeFileSync('data/rankings.json',JSON.stringify({updatedAt:keep,asOf:dates.at(-1),demo:ath.some(a=>a.demo),provisional:true,config:CONFIG,entries}));
console.log(`Rankings OK: ${entries.length} athletes, ${dates.length} snapshots, ${errors.length} flagged records`);
