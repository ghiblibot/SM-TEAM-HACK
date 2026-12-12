const API_BASE='https://sm-team-hack.akifahmmedmubinsardar.workers.dev';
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
