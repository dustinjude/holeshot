const route='/api/vegas-life', versionKey='vegas.backup.revision';
let revision=null, busy=false, timer=0, last='', stopped=false;
const permitted=key=>key==='vegas.life'||/^holeshot\.velvet\.[\w.]+$/.test(key);
function snapshot(){return Object.fromEntries(Object.keys(localStorage).filter(permitted).sort().map(key=>[key,localStorage.getItem(key)]));}
async function connect(restore){
  const response=await fetch(route,{cache:'no-store',signal:AbortSignal.timeout(2500)});
  if(!response.ok)throw Error('unavailable');
  const saved=await response.json();
  if(!Number.isSafeInteger(saved.revision))throw Error('unavailable');
  const localRevision=Number(localStorage.getItem(versionKey)||0);
  if(saved.snapshot&&(!localStorage.getItem('vegas.life')||saved.revision>localRevision)){
    if(!restore){stopped=true;return;}
    for(const key of Object.keys(localStorage).filter(permitted))localStorage.removeItem(key);
    for(const [key,value] of Object.entries(saved.snapshot))if(permitted(key)&&typeof value==='string')localStorage.setItem(key,value);
    last=JSON.stringify(snapshot());
  }
  revision=saved.revision;localStorage.setItem(versionKey,String(revision));
}
async function flush(){
  if(busy||stopped||!navigator.onLine)return;
  busy=true;
  try{
    if(revision===null)await connect(false);
    if(stopped)return;
    const data=snapshot(),serialized=JSON.stringify(data);
    if(!data['vegas.life']||serialized===last)return;
    const response=await fetch(route,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({revision,snapshot:data}),signal:AbortSignal.timeout(8000)});
    if(response.status===409){stopped=true;return;}
    if(!response.ok)throw Error('unavailable');
    revision=(await response.json()).revision;localStorage.setItem(versionKey,String(revision));last=serialized;
    if(JSON.stringify(snapshot())!==last)schedule();
  }catch{}finally{busy=false;}
}
function schedule(){if(timer||stopped)return;timer=setTimeout(()=>{timer=0;flush();},750);}
try{await connect(true);}catch{}
window.vegasBackup=schedule;
window.addEventListener('online',schedule);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
function loadGame(src,tries=3){
  return new Promise((resolve,reject)=>{
    const attempt=n=>{
      const s=document.createElement('script');
      s.src=n===1?src:`${src}${src.includes('?')?'&':'?'}r=${Date.now()}`;
      s.onload=()=>resolve();
      s.onerror=()=>{
        s.remove();
        if(n<tries)setTimeout(()=>attempt(n+1),350*n);
        else reject(new Error('Failed to load game script'));
      };
      (document.body||document.head).appendChild(s);
    };
    attempt(1);
  });
}
const gameUrl=new URL('../js/vegas.js',import.meta.url).href;
try{
  await loadGame(gameUrl);
  document.getElementById('vegas-loading')?.remove();
}catch{
  const el=document.getElementById('vegas-loading');
  if(el){
    el.innerHTML='';
    el.style.textAlign='center';
    const msg=document.createElement('div');
    msg.textContent='Could not finish loading Las Vegas.';
    msg.style.marginBottom='14px';
    const btn=document.createElement('button');
    btn.type='button';
    btn.textContent='Tap to retry';
    btn.style.cssText='font:600 16px system-ui,sans-serif;padding:10px 18px;border-radius:10px;border:1px solid #efca82;background:#332634;color:#efca82;cursor:pointer';
    btn.onclick=()=>location.reload();
    el.append(msg,btn);
  }
}
