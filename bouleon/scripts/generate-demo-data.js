// Generates FICTIONAL demonstration data. Nothing here is a real result.
const fs=require('fs');let s=42;const R=()=>(s=(s*1664525+1013904223)%4294967296)/4294967296;
const pick=a=>a[Math.floor(R()*a.length)];
const F=['Alex','Marc','Luc','Noa','Eli','Sam','Yan','Ravi','Tom','Ines','Lea','Mia','Nina','Omar','Paco','Rui','Sven','Tao','Uma','Vik'];
const A=['Bar','Cor','Dal','Fen','Gor','Hal','Jav','Kel','Lor','Mar','Nor','Pel','Qui','Ren','Sal','Tor','Vel','Wen','Zan'],B=['dane','lon','mer','nier','sky','tell','vard','wick','zo','rand','mont'];
const CC=['FR','FR','FR','FR','TH','TH','TH','MG','ES','ES','IT','BE','CH','DE','GB','US','CA','DZ','MA','TN','SN','CM','JP','VN','LA','PT','NL','BR','AU'];
const ath=[];for(let i=1;i<=600;i++)ath.push({id:'A'+String(i).padStart(4,'0'),name:pick(F)+' '+pick(A)+pick(B),cc:pick(CC),skill:(R()+R()+R())*1.4,demo:true});
const cats=['Grand Prix','International','National'],tours=[],matches=[];let mid=1;
const RN=['Round of 64','Round of 32','Round of 16','Quarter-final','Semi-final','Final'],PL=[33,17,9,5,3,2];
for(let t=0;t<20;t++){const d=new Date(Date.UTC(2026,0,10+14*t)).toISOString().slice(0,10),tid='T'+String(t+1).padStart(3,'0');
 let pool=[...ath].sort(()=>R()-.5).slice(0,64),res={},r=0;const cat=cats[t%3==0?0:t%3==1?1:2];
 while(pool.length>1){const nx=[];for(let i=0;i<pool.length;i+=2){const a=pool[i],b=pool[i+1],aw=R()<1/(1+Math.exp(-(a.skill-b.skill)*1.6)),w=aw?a:b,l=aw?b:a,ls=Math.floor(R()*13);
  matches.push({id:'M'+String(mid++).padStart(6,'0'),t:tid,d,a:a.id,b:b.id,sa:aw?13:ls,sb:aw?ls:13,r:RN[r],demo:true});res[l.id]=PL[r];nx.push(w)}pool=nx;r++}
 res[pool[0].id]=1;tours.push({id:tid,name:'DEMO '+cat+' '+(t+1),d,cc:pick(CC),cat,demo:true,results:Object.entries(res).map(([id,p])=>({id,p})).sort((x,y)=>x.p-y.p)})}
const out=ath.map(({skill,...a})=>a);
fs.writeFileSync('data/athletes.json',JSON.stringify(out));fs.writeFileSync('data/matches.json',JSON.stringify(matches));fs.writeFileSync('data/tournaments.json',JSON.stringify(tours));
console.log(`Demo data: ${out.length} athletes, ${matches.length} matches, ${tours.length} tournaments`);
