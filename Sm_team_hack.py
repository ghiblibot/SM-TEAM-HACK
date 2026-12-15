#!/usr/bin/env python3
# SM TEAM HACK - Termux companion dashboard
# The website API is the only source of login and signal data.
# No password or signal-generation logic is stored in this file.

from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import json
import threading
import webbrowser
import time

API_BASE = "https://sm-team-hack-test-api.mdmubinsardar615.workers.dev"
HOST = "127.0.0.1"
PORT = 8765

PAGE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#070b18"><title>SM TEAM HACK</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(circle at 20% 10%,#17254a,#080b18 52%,#03050c);color:#e9faff;font-family:Arial,sans-serif;overflow-x:hidden}
.drop{position:fixed;top:-30px;width:2px;height:22px;background:linear-gradient(transparent,#4beaff);opacity:.45;animation:fall linear infinite;pointer-events:none}
@keyframes fall{to{transform:translateY(110vh)}}
.wrap{width:min(92%,520px);margin:8vh auto 30px;position:relative}.panel{background:#0b1224eF;border:1px solid #27dfff66;border-radius:22px;padding:24px;box-shadow:0 0 35px #00cfff22, inset 0 0 25px #112a4a66}
.brand{text-align:center;font-size:clamp(25px,7vw,36px);font-weight:900;letter-spacing:2px;color:#9ff6ff;text-shadow:0 0 16px #00d9ff;margin:8px 0}
.sub{text-align:center;color:#7da9bb;font-size:12px;letter-spacing:2px;margin-bottom:22px}
.ticker{min-height:48px;padding:13px;border:1px solid #1a8da5;border-radius:12px;background:#071a2b;color:#b9f7ff;text-align:center;font-size:13px;line-height:1.5;margin-bottom:20px}
input{width:100%;padding:15px;border-radius:11px;border:1px solid #32dff5;background:#050b18;color:white;font-size:16px;outline:none}
button{width:100%;padding:14px;margin-top:13px;border:0;border-radius:11px;background:linear-gradient(90deg,#087eaa,#13c7d9);color:#001018;font-weight:900;letter-spacing:1px;font-size:14px}
.small{color:#82aab8;text-align:center;font-size:12px;margin-top:13px}.error{color:#ff8b9b;text-align:center;margin-top:12px;font-size:13px}
.hidden{display:none!important}.status{display:flex;justify-content:space-between;align-items:center;margin:4px 0 18px;color:#9dbcc8;font-size:12px;letter-spacing:1px}
.live{color:#72ffbd;font-weight:bold}.signal{border:1px solid #27dfff88;border-radius:18px;padding:24px 15px;text-align:center;background:linear-gradient(145deg,#101d38,#07101e);box-shadow:0 0 24px #00cfff20}
.label{color:#79aebd;font-size:12px;letter-spacing:2px}.period{font-size:20px;font-weight:bold;margin:10px 0 22px;overflow-wrap:anywhere}
.pred{font-size:clamp(42px,13vw,62px);font-weight:900;color:#8ef5ff;text-shadow:0 0 20px #00dfff;letter-spacing:3px;margin:10px 0}
.conf{color:#b3dce7;margin-top:12px;font-size:14px}.wait{font-size:22px;font-weight:800;color:#ffd783;margin:24px 0}
.foot{color:#65899a;font-size:11px;text-align:center;margin-top:18px;line-height:1.6}
</style></head><body>
<div id="drops"></div><main class="wrap"><section class="panel">
<div class="brand">SM TEAM HACK 🚫</div><div class="sub">SM TEAM BD • LIVE SIGNAL MIRROR</div>
<div class="ticker" id="ticker">WELCOME TO SM TEAM HACK BD!</div>
<section id="login">
<input id="password" type="password" autocomplete="current-password" placeholder="Enter member password">
<button id="unlock">UNLOCK ACCESS</button><div class="error" id="loginError"></div>
<div class="small">Website authentication • Secure server-side verification</div>
</section>
<section id="dash" class="hidden">
<div class="status"><span>SM TEAM BD</span><span class="live">● LIVE</span></div>
<div class="signal"><div class="label">NEXT SIGNAL</div><div class="period" id="period">—</div><div class="pred" id="prediction">WAITING</div><div class="conf" id="confidence">Awaiting verified data</div><div class="small" id="signalStatus"></div></div>
<button id="logout">LOG OUT</button>
<div class="foot">Signals are read from the SM TEAM HACK website API. This app does not create predictions.<br><span id="connection">Connecting…</span></div>
</section></section></main>
<script>
const messages=['WELCOME TO SM TEAM HACK BD!','Always follow your six-step strategy.','Do not be greedy. Play with discipline and avoid unnecessary risks.','AI-based signals are not fully reliable and do not guarantee wins. Use your own judgment.'];
let mi=0,token='',busy=false;
const $=id=>document.getElementById(id);
setInterval(()=>{$('ticker').textContent=messages[mi++%messages.length]},5000);
for(let i=0;i<32;i++){let d=document.createElement('i');d.className='drop';d.style.left=(Math.random()*100)+'%';d.style.animationDuration=(3+Math.random()*7)+'s';d.style.animationDelay=(-Math.random()*8)+'s';$('drops').appendChild(d)}
async function api(path,opts={}){const r=await fetch('/proxy'+path,{...opts,headers:{'content-type':'application/json',...(opts.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error||'Request failed');return d}
$('unlock').onclick=async()=>{if(busy)return;busy=true;$('loginError').textContent='Checking access…';try{const d=await api('/login',{method:'POST',body:JSON.stringify({password:$('password').value})});if(d.role!=='member')throw Error('Member access required.');token=d.token;$('password').value='';$('login').classList.add('hidden');$('dash').classList.remove('hidden');$('loginError').textContent='';await refresh();poll()}catch(e){$('loginError').textContent=e.message}finally{busy=false}};
$('password').addEventListener('keydown',e=>{if(e.key==='Enter')$('unlock').click()});
$('logout').onclick=()=>{token='';$('dash').classList.add('hidden');$('login').classList.remove('hidden');$('prediction').textContent='WAITING';$('period').textContent='—';$('confidence').textContent='Awaiting verified data';$('connection').textContent='Disconnected'}};
async function refresh(){if(!token)return;try{const d=await api('/member/summary',{headers:{authorization:'Bearer '+token}});const s=d.signal||null;$('period').textContent=d.nextPeriod||s?.period_id||'—';if(s&&s.prediction){$('prediction').textContent=String(s.prediction).toUpperCase();$('confidence').textContent=s.confidence||'Confidence not provided';$('signalStatus').textContent=s.status?'STATUS: '+String(s.status).toUpperCase():''}else{$('prediction').textContent='WAITING';$('confidence').textContent='Awaiting verified website signal';$('signalStatus').textContent=''}$('connection').textContent='Connected • Updated '+new Date().toLocaleTimeString()}catch(e){$('connection').textContent='Connection lost • Reconnecting…';if(String(e.message).includes('session')||String(e.message).includes('Invalid')){token='';$('dash').classList.add('hidden');$('login').classList.remove('hidden');$('loginError').textContent='Session expired. Please log in again.'}}}
function poll(){if(!token)return;refresh().finally(()=>{if(token)setTimeout(poll,3000)})}
</script></body></html>"""

class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload, content_type="application/json; charset=utf-8"):
        data = payload if isinstance(payload, bytes) else payload.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            self._send(200, PAGE, "text/html; charset=utf-8")
            return
        if self.path == "/favicon.ico":
            self._send(204, b"", "image/x-icon")
            return
        if self.path == "/proxy/member/summary":
            self._proxy("GET", "/api/member/summary", None)
            return
        self._send(404, json.dumps({"error": "Not found"}))

    def do_POST(self):
        if self.path == "/proxy/login":
            length = int(self.headers.get("Content-Length", "0"))
            try:
                body = json.loads(self.rfile.read(length) or b"{}")
            except Exception:
                self._send(400, json.dumps({"error": "Invalid request"}))
                return
            password = body.get("password")
            if not isinstance(password, str) or not password:
                self._send(400, json.dumps({"error": "Enter your password"}))
                return
            self._proxy("POST", "/api/login", {"password": password, "device": {"name": "Termux companion", "platform": "Android / Termux"}})
            return
        self._send(404, json.dumps({"error": "Not found"}))

    def _proxy(self, method, path, payload):
        headers = {"Accept": "application/json", "User-Agent": "SM-TEAM-HACK-Termux/1.0"}
        auth = self.headers.get("Authorization")
        if auth:
            headers["Authorization"] = auth
        data = json.dumps(payload).encode() if payload is not None else None
        if data is not None:
            headers["Content-Type"] = "application/json"
        req = Request(API_BASE + path, data=data, headers=headers, method=method)
        try:
            with urlopen(req, timeout=15) as response:
                result = response.read()
                self._send(response.status, result)
        except HTTPError as e:
            self._send(e.code, e.read())
        except (URLError, TimeoutError) as e:
            self._send(502, json.dumps({"error": "Website API unavailable. Reconnecting…"}))
        except Exception:
            self._send(502, json.dumps({"error": "Could not reach website API."}))

    def log_message(self, fmt, *args):
        pass

def main():
    server = HTTPServer((HOST, PORT), Handler)
    url = f"http://{HOST}:{PORT}"
    print("\nSM TEAM HACK Termux companion")
    print(f"Open in your browser: {url}")
    print("Keep this Termux session running. Press CTRL+C to stop.\n")
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
