// Importer for a FUTURE authorized API. No API is configured by default, so this does nothing until you set one up.
// Config: config/config.json (copy config.example.json) OR env vars BOULEON_API_URL / BOULEON_API_KEY (GitHub secrets).
const fs=require('fs'),{validate}=require('./validation');
(async()=>{let c={};try{c=JSON.parse(fs.readFileSync('config/config.json','utf8'))}catch{}
 const url=process.env.BOULEON_API_URL||c.apiUrl,key=process.env.BOULEON_API_KEY||c.apiKey;
 if(!url){console.log('[import] No API configured - skipping. Site keeps using existing (demo) data.');return}
 let sync={};try{sync=JSON.parse(fs.readFileSync('data/sync.json','utf8'))}catch{}
 const ath=JSON.parse(fs.readFileSync('data/athletes.json')),ms=JSON.parse(fs.readFileSync('data/matches.json'));
 const got=[];let next=`${url}${url.includes('?')?'&':'?'}${sync.lastSync?'since='+encodeURIComponent(sync.lastSync):''}`;
 const started=new Date().toISOString();
 try{while(next){const r=await fetch(next,{headers:key?{Authorization:'Bearer '+key}:{}});if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();got.push(...(j.results||[]));next=j.next||null}}
 catch(e){console.error('[import] FAILED, keeping previous data:',e.message);process.exit(1)}
 // ASSUMED response shape {results:[{id,t,d,a,b,sa,sb}],next}; adapt here to the real API's format.
 const {ok,errors}=validate(got,new Set(ath.map(a=>a.id)),new Set(ms.map(m=>m.id)));
 errors.forEach(e=>console.warn('[import] rejected',e));
 fs.writeFileSync('data/matches.json.tmp',JSON.stringify([...ms,...ok]));fs.renameSync('data/matches.json.tmp','data/matches.json');
 fs.writeFileSync('data/sync.json',JSON.stringify({lastSync:started}));console.log(`[import] ${ok.length} new, ${errors.length} rejected`)})();
