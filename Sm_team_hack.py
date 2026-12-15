#!/usr/bin/env python3
# SM TEAM BD HACK - Native Termux screen. No browser is opened.
import json, os, sys, time, getpass
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

API = "https://sm-team-hack-test-api.mdmubinsardar615.workers.dev"
POLL = 3
R, C, G, Y, B, M, W, D = ("\033[0m","\033[96m","\033[92m","\033[93m","\033[94m","\033[95m","\033[97m","\033[2m")

def clear():
    print("\033[2J\033[H", end="", flush=True)

def request(path, method="GET", payload=None, token=None):
    h={"Accept":"application/json","User-Agent":"SM-TEAM-BD-HACK-Termux/2.0"}
    body=None
    if payload is not None:
        body=json.dumps(payload).encode()
        h["Content-Type"]="application/json"
    if token: h["Authorization"]="Bearer "+token
    try:
        req=Request(API+path,data=body,headers=h,method=method)
        with urlopen(req,timeout=12) as res:
            raw=res.read().decode()
            return res.status, json.loads(raw) if raw else {}
    except HTTPError as e:
        try: return e.code,json.loads(e.read().decode() or "{}")
        except Exception: return e.code,{"error":"HTTP "+str(e.code)}
    except (URLError,TimeoutError) as e:
        return 0,{"error":"Network unavailable; retrying"}
    except Exception as e:
        return 0,{"error":str(e)}

def banner(subtitle="SECURE MEMBER ACCESS"):
    clear()
    print(C+"\033[1m"+"╔"+"═"*44+"╗")
    print("║"+ "SM TEAM BD HACK".center(44)+"║")
    print("╚"+"═"*44+"╝"+R)
    print(M+"             ◆  LIVE SIGNAL TERMINAL  ◆"+R)
    print(D+"             "+subtitle+R)
    print(C+"─"*46+R)

def login():
    while True:
        banner()
        print(Y+"\n             MEMBER LOGIN"+R)
        try: password=getpass.getpass("\n  Enter website member password: ")
        except (EOFError,KeyboardInterrupt): raise KeyboardInterrupt
        if not password:
            print(Y+"  Password required."+R); time.sleep(1); continue
        code,data=request("/api/login","POST",{"password":password,"device":{"name":"Termux","platform":"Android / Termux"}})
        if code==200 and data.get("token") and data.get("role")=="member":
            return data["token"]
        print("\n"+Y+"  Login failed: "+str(data.get("error") or data.get("message") or "Check member password")+R)
        time.sleep(1.5)

def panel(token):
    while True:
        code,data=request("/api/member/summary",token=token)
        if code in (401,403):
            print(Y+"\nSession expired. Please log in again."+R); time.sleep(1); return
        if code==200:
            sig=data.get("signal") or {}
            period=data.get("nextPeriod") or sig.get("period_id") or "—"
            pred=str(sig.get("prediction") or "WAITING FOR SIGNAL").upper()
            conf=sig.get("confidence") or "Awaiting website signal"
            state=G+"● CONNECTED"+R
            err=""
        else:
            period="—"; pred="WAITING FOR SIGNAL"; conf="Reconnecting to website signal source…"
            state=Y+"● RECONNECTING"+R; err=data.get("error","")
        clear()
        print(C+"\033[1m"+"╔"+"═"*44+"╗")
        print("║"+"SM TEAM BD HACK".center(44)+"║")
        print("╚"+"═"*44+"╝"+R)
        print(" "+state+"                         "+D+"LIVE"+R)
        print(C+"─"*46+R)
        print(B+"\n          ┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓")
        print("          ┃       NEXT SIGNAL        ┃")
        print("          ┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛"+R)
        print("\n          "+D+"PERIOD"+R)
        print("          "+W+"\033[1m"+str(period)+R)
        print("\n          "+D+"PREDICTION"+R)
        if pred=="BIG": print("          "+G+"\033[1m"+pred+R)
        elif pred=="SMALL": print("          "+Y+"\033[1m"+pred+R)
        else: print("          "+Y+"\033[1m"+pred+R)
        print("\n          "+D+"CONFIDENCE"+R)
        print("          "+M+str(conf)+R)
        if sig.get("status"): print("\n          "+D+"STATUS: "+str(sig["status"]).upper()+R)
        print(C+"\n"+"─"*46+R)
        if err: print(Y+" "+str(err)+R)
        print(D+"  Auto refresh: 3 seconds  |  CTRL+C to exit"+R)
        print(D+"  Signals are supplied by the website API only."+R)
        time.sleep(POLL)

def main():
    try:
        while True:
            token=login()
            panel(token)
    except KeyboardInterrupt:
        print("\n"+C+"SM TEAM BD HACK closed."+R)
    except Exception as e:
        print("\n"+Y+"Error: "+str(e)+R)

if __name__=="__main__": main()
