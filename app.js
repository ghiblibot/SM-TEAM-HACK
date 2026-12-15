const API_BASE='https://sm-team-hack-test-api.mdmubinsardar615.workers.dev';
const $=s=>document.querySelector(s);
const loginView=$('#loginView'),dashboardView=$('#dashboardView'),adminView=$('#adminView');
let deferredPrompt=null;
const messages=['WELCOME TO SM TEAM HACK BD!'];
function deviceInfo(){
 const ua=navigator.userAgent;
 const platform=/Android/i.test(ua)?'Android device':/iPhone|iPad/i.test(ua)?'iOS device':/Windows/i.test(ua)?'Windows device':'Browser device';
 const name=$('#deviceName'),details=$('#devicePlatform');
 if(name)name.textContent=platform;
 if(details)details.textContent=navigator.platform+' • '+platform+' (best-effort browser information)';
}
function show(view){
 [loginView,dashboardView,adminView].forEach(v=>v&&v.classList.add('hidden'));
 view&&view.classList.remove('hidden');
}
function renderRows(selector,rows,keys){
 const body=$(selector);if(!body)return;
 body.innerHTML='';
 if(!rows.length){body.innerHTML='<tr><td colspan="4" class="muted">No verified records available.</td></tr>';return}
 rows.slice(0,10).forEach(row=>{
  const tr=document.createElement('tr');
  keys.forEach(k=>{const td=document.createElement('td');td.textContent=row[k]??'—';tr.appendChild(td)});
  body.appendChild(tr);
 });
}
async function loadDashboard(){
 try{
  const r=await fetch(API_BASE+'/api/public/summary',{headers:{accept:'application/json'}});
  if(!r.ok)throw new Error('Dashboard API HTTP '+r.status);
  const d=await r.json(),s=d.signal||null;
  $('#targetPeriod').textContent=s?.period_id||'—';
  $('#prediction').textContent=s?.prediction||'WAITING FOR SIGNAL';
  $('#confidence').textContent=s?.confidence||'Awaiting website signal';
  const count=$('#signalCount');if(count)count.textContent=(d.signals||[]).length;
  renderRows('#historyRows',d.history||[],['period_id','result_number','big_small','color_result']);
  renderRows('#activityRows',d.signals||[],['period_id','prediction','actual_result','status']);
 }catch(err){
  const p=$('#prediction');if(p)p.textContent='WAITING FOR SIGNAL';
  const c=$('#confidence');if(c)c.textContent=err.message||'Reconnecting to website API';
 }
}
async function loadAdmin(){return;}
const menuBtn=$('#menuBtn'),menu=$('#menu');
if(menuBtn)menuBtn.onclick=()=>menu.classList.toggle('hidden');
const adminNav=$('#adminNav');if(adminNav)adminNav.hidden=true;
const logout=$('#logoutBtn');if(logout)logout.hidden=true;
const install=$('#installBtn');
if(install)install.onclick=async()=>{if(deferredPrompt){await deferredPrompt.prompt();deferredPrompt=null}else alert('Use your browser menu → Add to Home screen.');menu.classList.add('hidden')};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e});
deviceInfo();
// Welcome-only intro: keep the existing title/character/bag animation, then open the dashboard.
document.body.classList.add('login-screen');
const introForm=$('#loginForm'); if(introForm) introForm.remove();
['.login-prompt','.photo-frame','.tiny'].forEach(sel=>{const el=$(sel);if(el)el.remove()});
const introScene=$('.intro-scene');
if(introScene&&!introScene.querySelector('.rising-envelope')){const envelope=document.createElement('span');envelope.className='rising-envelope';envelope.textContent='✉';introScene.appendChild(envelope)}
show(loginView);
loadDashboard();
window.setTimeout(()=>{document.body.classList.remove('login-screen');show(dashboardView)},8200);
setInterval(loadDashboard,30000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
