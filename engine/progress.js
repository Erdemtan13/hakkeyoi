// Tiny dependency-free progress bar.
// Terminal (TTY): redraws one line in place.  CI / piped logs (GitHub Actions): prints a fresh line every
// PROGRESS_STEP percent (default 5) so the log shows movement without thousands of lines.
const tty=!!process.stdout.isTTY,STEP=Math.max(1,+process.env.PROGRESS_STEP||5),W=28;
function bar(label,total){
 let n=0,last=-1;const t0=Date.now();
 const draw=(note='',final=false)=>{
  const pct=total?Math.floor(n/total*100):100,fill=Math.round(W*pct/100);
  const line=`${label.padEnd(18)} [${'█'.repeat(fill)}${'░'.repeat(W-fill)}] ${String(pct).padStart(3)}% ${String(n).padStart(String(total).length)}/${total}${note?'  '+note:''}`;
  if(tty){process.stdout.write('\r\x1b[2K'+line+(final?'\n':''))}
  else if(final||pct>=last+STEP||pct===100&&last<100){console.log(line);last=pct}};
 if(!total){console.log(`${label.padEnd(18)} nothing to do`);return{tick(){},done(){}}}
 draw();
 return{
  tick(note,by=1){n=Math.min(total,n+by);draw(note)},
  done(){n=total;draw(`done in ${((Date.now()-t0)/1000).toFixed(1)}s`,true)}}}
// console.warn/log would garble an in-place bar, so clear the line first when on a terminal
if(tty)for(const k of ['log','warn','error']){const o=console[k].bind(console);console[k]=(...a)=>{process.stdout.write('\r\x1b[2K');o(...a)}}
module.exports={bar};
