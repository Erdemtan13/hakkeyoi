const http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json'};
http.createServer((q,s)=>{let f=path.join(__dirname,'..',decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/')||f.endsWith(path.sep))f+='index.html';
fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end('Not found')}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'text/plain'});s.end(d)})}).listen(8080,()=>console.log('hakkeyoi running: open http://localhost:8080 (Ctrl+C to stop)'));
