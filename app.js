const API_BASE='https://sm-team-hack.akifahmmedmubinsardar.workers.dev';
const $=s=>document.querySelector(s);
const loginView=$('#loginView'),dashboardView=$('#dashboardView');
let deferredPrompt=null;
const messages=['WELCOME TO SM TEAM HACK BD!','Always follow your six-step strategy.','Do not be greedy. Play with discipline.','Signals are probabilistic and never guarantee wins.'];
let msgIndex=0;
function showDashboard(){if(loginView)loginView.classList.add('hidden');if(dashboardView)dashboardView.classList.remove('hidden');document.body.classList.remove('login-screen');const menuBtn=$('#menuBtn');if(menuBtn)menuBtn.hidden=false}
function deviceInfo(){const ua=navigator.userAgent;const platform=/Android/i.test(ua)?'Android device':/iPhone|iPad/i.test(ua)?'iOS device':/Windows/i.test(ua)?'Windows device':'Browser device';const n=$('#deviceName'),p=$('#devicePlatform');if(n)n.textContent=platform;if(p)p.textContent=navigator.platform+' • '+platform+' (browser-reported)'}
function rotateMessage(){const el=$('#tickerText');if(el)el.textContent=messages[msgIndex++%messages.length]}
function renderRows(selector,rows,keys){const body=$(selector);if(!body)return;body.innerHTML='';if(!rows.length){body.innerHTML='<tr><td colspan="4" class="muted">No verified records available.</td></tr>';return}rows.slice(0,10).forEach(row=>{const tr=document.createElement('tr');keys.forEach(k=>{const td=document.createElement('td');td.textContent=row[k]??'—';tr.appendChild(td)});body.appendChild(tr)})}
async function loadDashboard(){try{const [mr,sr]=await Promise.all([fetch(API_BASE+'/api/test-market',{headers:{accept:'application/json'}}),fetch(API_BASE+'/api/public/signal',{headers:{accept:'application/json'}})]);if(!mr.ok)throw new Error('Market API HTTP '+mr.status);if(!sr.ok)throw new Error('Signal API HTTP '+sr.status);const [market,signalData]=await Promise.all([mr.json(),sr.json()]);const rows=(market.sample||[]).map(x=>({period_id:x.issueNumber??'—',result_number:x.number??'—',big_small:Number(x.number)>=5?'BIG':'SMALL',color_result:x.color??x.colour??'—'}));renderRows('#historyRows',rows,['period_id','result_number','big_small','color_result']);const s=signalData.signal;const p=$('#prediction');if(p)p.textContent=s?.prediction||'WAITING FOR SIGNAL';const conf=$('#confidence');if(conf)conf.textContent=s?(String(s.confidence||'NORMAL').toUpperCase()+' CONFIDENCE'):'No saved signal is available yet.';const count=$('#signalCount');if(count)count.textContent=String((signalData.signals||[]).length);const target=$('#targetPeriod');if(target)target.textContent=s?.period_id||'—';}catch(err){const p=$('#prediction');if(p)p.textContent='DATA UNAVAILABLE';const conf=$('#confidence');if(conf)conf.textContent=err.message||'Reconnecting…';}}
const menuBtn=$('#menuBtn'),menu=$('#menu');if(menuBtn&&menu)menuBtn.onclick=()=>menu.classList.toggle('hidden');
['#adminNav','#logoutBtn'].forEach(s=>{const el=$(s);if(el){el.hidden=true;el.remove()}});
const install=$('#installBtn');if(install)install.onclick=async()=>{if(deferredPrompt){await deferredPrompt.prompt();deferredPrompt=null}else alert('Use your browser menu → Add to Home screen.');if(menu)menu.classList.add('hidden')};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e});
deviceInfo();document.body.classList.add('login-screen');
if($('#loginForm'))$('#loginForm').remove();
['.login-prompt','.photo-frame','.tiny'].forEach(s=>{const el=$(s);if(el)el.remove()});
const scene=$('.intro-scene');if(scene&&!scene.querySelector('.rising-envelope')){const env=document.createElement('span');env.className='rising-envelope';env.textContent='✉';scene.appendChild(env)}
if(loginView)loginView.classList.remove('hidden');
loadDashboard();rotateMessage();setInterval(rotateMessage,5000);
// Reveal the dashboard exactly when the character begins the bag-opening pull.
let introFinished=false;
function finishIntro(){if(introFinished)return;introFinished=true;showDashboard();}
const bag=$('.animated-bag');
if(bag){
  bag.addEventListener('animationstart',event=>{
    if(event.animationName==='bag-open')finishIntro();
  });
}
// CSS starts the bag-opening/pulling motion at 6.85s. This is only a fallback
// for browsers that do not dispatch animationstart (including reduced-motion mode).
window.setTimeout(finishIntro,6850);
setInterval(loadDashboard,30000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
