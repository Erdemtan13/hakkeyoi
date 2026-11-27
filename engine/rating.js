// PROVISIONAL scoring method - NOT an official pétanque ranking. Replace freely.
// rating = base + sum over matches/tournaments of (points * tournament importance * time decay) + consistency bonus
const CONFIG={base:1000,winPoints:20,lossPoints:-12,marginBonusPerPoint:0.8,
 importance:{'Grand Prix':3,'International':2,'National':1},
 placingBonus:{1:150,2:90,3:50,5:20,9:8,17:3,33:0},
 consistencyWeight:60,consistencyMinGames:10,useTimeDecay:true,halfLifeDays:180};
function compute(athletes,matches,tournaments,asOf,C=CONFIG){
 const T=Object.fromEntries(tournaments.map(t=>[t.id,t])),S={};
 athletes.forEach(a=>S[a.id]={rating:C.base,w:0,l:0});
 const dec=d=>C.useTimeDecay?Math.pow(.5,(Date.parse(asOf)-Date.parse(d))/864e5/C.halfLifeDays):1;
 for(const m of matches){if(m.d>asOf)continue;const k=(C.importance[T[m.t]?.cat]||1)*dec(m.d),aw=m.sa>m.sb,W=S[aw?m.a:m.b],L=S[aw?m.b:m.a];
  if(!W||!L)continue;W.w++;L.l++;W.rating+=(C.winPoints+C.marginBonusPerPoint*Math.abs(m.sa-m.sb))*k;L.rating+=C.lossPoints*k}
 for(const t of tournaments){if(t.d>asOf)continue;for(const r of t.results)if(S[r.id])S[r.id].rating+=(C.placingBonus[r.p]||0)*(C.importance[t.cat]||1)*dec(t.d)}
 for(const a of athletes){const x=S[a.id],g=x.w+x.l;if(g)x.rating+=C.consistencyWeight*(x.w/g)*Math.min(1,g/C.consistencyMinGames);x.rating=Math.round(x.rating*10)/10}
 return S}
function rank(athletes,S){return [...athletes].sort((a,b)=>S[b.id].rating-S[a.id].rating||a.id.localeCompare(b.id)).map((a,i)=>({...a,rank:i+1,...S[a.id]}))}
module.exports={CONFIG,compute,rank};
