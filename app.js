const API_BASE='https://sm-team-hack-test-api.mdmubinsardar615.workers.dev';
const $=s=>document.querySelector(s);
const passwordInput=$('#password'),passwordToggle=$('#togglePassword');
if(passwordInput&&passwordToggle){
  passwordToggle.addEventListener('click',()=>{
    const reveal=passwordInput.type==='password';
    passwordInput.type=reveal?'text':'password';
    passwordToggle.setAttribute('aria-label',reveal?'Hide password':'Show password');
    passwordToggle.setAttribute('aria-pressed',String(reveal));
    passwordToggle.title=reveal?'Hide password':'Show password';
  });
}

const loginView=$('#loginView'),dashboardView=$('#dashboardView'),adminView=$('#adminView');
document.body.classList.add('login-screen');
let deferredPrompt=null, sessionSignals=[];
// Keep dashboard overflow menu out of the login interface.
$('#menuBtn').hidden=!loginView.classList.contains('hidden');
const messages=['WELCOME TO SM TEAM HACK BD!','Always follow your six-step strategy.','Do not be greedy. Play with discipline and avoid unnecessary risks.','AI-based signals are not fully reliable and do not guarantee wins. Use your own judgment.'];
let msgIndex=0;
function show(view){[loginView,dashboardView,adminView].forEach(v=>v.classList.add('hidden'));view.classList.remove('hidden');const onLogin=view===loginView;document.body.classList.toggle('login-screen',onLogin);$('#menuBtn').hidden=onLogin;if(onLogin)$('#menu').classList.add('hidden')}
function deviceInfo(){const ua=navigator.userAgent;let platform=/Android/i.test(ua)?'Android device':/iPhone|iPad/i.test(ua)?'iOS device':/Windows/i.test(ua)?'Windows device':'Browser device';$('#deviceName').textContent=platform;$('#devicePlatform').textContent=navigator.platform+' • '+platform+' (best-effort browser information)'}
function rotateMessage(){if(!$('#tickerText'))return;$('#tickerText').textContent=messages[msgIndex++%messages.length]}
setInterval(rotateMessage,5000);
$('#menuBtn').onclick=()=>$('#menu').classList.toggle('hidden');
$('#adminNav').hidden=true;
$('#adminNav').onclick=()=>{show(adminView);$('#menu').classList.add('hidden');loadAdmin()};
$('#logoutBtn').onclick=()=>{sessionSignals=[];sessionStorage.removeItem('sm_session');sessionStorage.removeItem('sm_admin');$('#password').value='';$('#loginMsg').textContent='';$('#adminNav').hidden=true;show(loginView);$('#menu').classList.add('hidden')};
$('#loginForm').onsubmit=async e=>{e.preventDefault();$('#loginMsg').textContent='Checking access…';try{const r=await fetch(`${API_BASE}/api/login`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('#password').value,device:{name:navigator.platform,platform:navigator.userAgent}})});const d=await r.json();if(!r.ok)throw Error(d.error||'Login failed');sessionStorage.setItem('sm_session',d.token||'');sessionSignals=[];deviceInfo();if(d.role==='admin'){sessionStorage.setItem('sm_admin',d.token||'');$('#adminNav').hidden=false;$('#adminData').classList.remove('hidden');show(adminView);loadAdmin()}else{sessionStorage.removeItem('sm_admin');$('#adminNav').hidden=true;show(dashboardView);loadDashboard()}$('#password').value=''}catch(err){$('#loginMsg').textContent=err.message==='Failed to fetch'?'Backend is not configured yet.':err.message}};
async function loadDashboard(){try{const r=await fetch(`${API_BASE}/api/member/summary`,{headers:{authorization:'Bearer '+sessionStorage.getItem('sm_session')}});if(!r.ok)return;const d=await r.json();$('#targetPeriod').textContent=d.nextPeriod||'—';$('#prediction').textContent=d.signal?.prediction||'—';$('#confidence').textContent=d.signal?.confidence||'Awaiting verified data';renderRows('#historyRows',d.history||[],['period_id','result_number','big_small','color_result']);}catch{}}
async function loadAdmin(){try{const r=await fetch(`${API_BASE}/api/admin/summary`,{headers:{authorization:'Bearer '+sessionStorage.getItem('sm_admin')}});if(!r.ok)return;const d=await r.json();$('#periodTotal').textContent=d.periods??0;$('#signalTotal').textContent=d.signals??0;$('#deviceRows').textContent=`Devices: ${d.devices??0} • WIN: ${d.wins??0} • LOSS: ${d.losses??0} • Pending: ${d.pending??0}`}catch{}}
function renderRows(selector,rows,keys){const body=$(selector);body.innerHTML='';if(!rows.length){body.innerHTML='<tr><td colspan="4" class="muted">No verified records available.</td></tr>';return}rows.slice(0,10).forEach(row=>{const tr=document.createElement('tr');keys.forEach(k=>{const td=document.createElement('td');td.textContent=row[k]??'—';tr.appendChild(td)});body.appendChild(tr)})}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e});
$('#installBtn').onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null}else alert('Use your browser menu → Add to Home screen.');$('#menu').classList.add('hidden')};
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});


// Play the restored intro sequence once per page load; existing login/API logic stays intact.
document.documentElement.classList.add('intro-playing');
window.addEventListener('load',()=>{window.setTimeout(()=>document.documentElement.classList.remove('intro-playing'),5600)},{once:true});

/* Test-site visual, audio and voice feedback */
(()=>{
 const avatar=document.querySelector('.login-avatar');
 if(avatar){avatar.src='/mascot.svg';avatar.alt='SM TEAM BD masked mascot';}
 const frame=document.querySelector('.photo-frame');
 if(frame){frame.style.opacity='1';frame.style.animation='none';}
 const style=document.createElement('style');
 style.textContent=`.sound-toggle{border:1px solid #37e7ff99;border-radius:999px;background:#11132a;color:#baf8ff;padding:7px 11px;font-size:10px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 0 12px #37e7ff33}.login-welcome{justify-content:space-between!important;padding:0 12px}.login-welcome .sound-toggle{margin-left:auto}.topbar .sound-toggle{margin-left:auto;margin-right:10px}.login-avatar{object-fit:contain!important;background:linear-gradient(145deg,#17102d,#07101f)}`;
 document.head.appendChild(style);
 let soundOn=localStorage.getItem('sm_team_sound')!=='off',audio=null,lastSpoken='';
 const AC=window.AudioContext||window.webkitAudioContext;
 function tone(freq=660){if(!soundOn||!AC)return;try{audio=audio||new AC();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.exponentialRampToValueAtTime(.045,audio.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.19);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.2)}catch{}}
 function speak(message){if(!soundOn||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(message);u.lang='en-US';u.rate=.94;u.pitch=1;speechSynthesis.speak(u)}catch{}}
 function paint(){document.querySelectorAll('[data-sound-toggle]').forEach(b=>{b.textContent=soundOn?'SOUND: ON':'SOUND: OFF';b.setAttribute('aria-pressed',String(soundOn));});}
 function addToggle(parent){if(!parent||parent.querySelector('[data-sound-toggle]'))return;const b=document.createElement('button');b.type='button';b.className='sound-toggle';b.dataset.soundToggle='1';b.onclick=()=>{soundOn=!soundOn;localStorage.setItem('sm_team_sound',soundOn?'on':'off');if(!soundOn&&'speechSynthesis'in window)speechSynthesis.cancel();paint();if(soundOn){tone(780);speak('Sound alerts enabled')}};parent.appendChild(b);}
 addToggle(document.querySelector('.login-welcome'));
 addToggle(document.querySelector('.topbar'));
 paint();
 const nativeFetch=window.fetch.bind(window);
 window.fetch=async(input,init)=>{
  const response=await nativeFetch(input,init);
  const url=typeof input==='string'?input:(input&&input.url)||'';
  if(url.includes('/api/login'))response.clone().json().then(data=>{if(response.ok){tone(880);speak(data.role==='admin'?'Admin access granted':'Welcome. Member access granted')}else{tone(230);speak(data.error==='Incorrect password.'?'Incorrect password':data.error||'Login failed')} }).catch(()=>{});
  if(url.includes('/api/member/summary'))response.clone().json().then(data=>{
   if(typeof renderRows==='function')renderRows('#activityRows',data.signals||[],['period','prediction','actual_number','status']);
   const s=data.signal;if(!s)return;const key=[s.period_id,s.prediction,s.status].join('|');if(key===lastSpoken)return;lastSpoken=key;
   if(String(s.status).toUpperCase()==='WIN'){tone(920);speak('You win')}
   else if(String(s.status).toUpperCase()==='LOSS'){tone(260);speak('Signal result. Loss')}
   else{const high=String(s.confidence||'').toUpperCase().includes('HIGH');tone(high?840:610);speak((high?'High confidence':'Normal confidence')+' signal. '+String(s.prediction||''))}
  }).catch(()=>{});
  return response;
 };
})();
