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
async function loadDashboard(){try{const r=await fetch(API_BASE+'/api/test-market',{headers:{accept:'application/json'}});if(!r.ok)throw new Error('Market API HTTP '+r.status);const d=await r.json();const rows=(d.sample||[]).map(x=>({period_id:x.issueNumber??'—',result_number:x.number??'—',big_small:Number(x.number)>=5?'BIG':Number(x.number)<5?'SMALL':'—',color_result:x.color??x.colour??'—'}));renderRows('#historyRows',rows,['period_id','result_number','big_small','color_result']);const p=$('#prediction');if(p)p.textContent='WAITING FOR VERIFIED SIGNAL';const c=$('#confidence');if(c)c.textContent='No verified prediction is available yet.';const count=$('#signalCount');if(count)count.textContent='0';const target=$('#targetPeriod');if(target)target.textContent=rows[0]?.period_id||'—';}catch(err){const p=$('#prediction');if(p)p.textContent='MARKET DATA UNAVAILABLE';const c=$('#confidence');if(c)c.textContent=err.message||'Reconnecting…';}}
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
window.setTimeout(showDashboard,8200);
setInterval(loadDashboard,30000);
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
