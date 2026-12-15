#!/usr/bin/env python3
# SM TEAM BD HACK - standalone Termux dashboard
import os, sys, time, json, termios, tty
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

LOCAL_PASSWORD = "Sm_team_hack1"
API = "https://sm-team-hack-test-api.mdmubinsardar615.workers.dev"
POLL = 30
R="\033[0m"; C="\033[96m"; G="\033[92m"; Y="\033[93m"; B="\033[94m"; M="\033[95m"; W="\033[97m"; DIM="\033[2m"

def masked_input(prompt):
    print(prompt, end="", flush=True)
    fd=sys.stdin.fileno(); old=termios.tcgetattr(fd); chars=[]
    try:
        tty.setraw(fd)
        while True:
            ch=os.read(fd,1)
            if ch in (b"\r",b"\n"): break
            if ch==b"\x03": raise KeyboardInterrupt
            if ch in (b"\x7f",b"\x08"):
                if chars: chars.pop(); print("\b \b",end="",flush=True)
            elif ch and ch>=b" ":
                chars.append(ch); print("*",end="",flush=True)
    finally:
        termios.tcsetattr(fd,termios.TCSADRAIN,old); print()
    return b"".join(chars).decode("utf-8")

def clear(): print("\033[2J\033[H",end="",flush=True)

def banner():
    clear()
    print(C+"\033[1m"+"╔"+"═"*44+"╗")
    print("║"+"SM TEAM BD HACK".center(44)+"║")
    print("╚"+"═"*44+"╝"+R)
    print(M+"          ◆ TERMUX LIVE SIGNAL ◆"+R)

def login():
    while True:
        banner()
        print(Y+"\n             TERMUX LOGIN"+R)
        entered=masked_input("\n  Password: ")
        if entered==LOCAL_PASSWORD: return
        print(Y+"\n  Incorrect Termux password."+R); time.sleep(1.4)

def get_signal():
    req=Request(API+"/api/public/summary",headers={"Accept":"application/json","User-Agent":"SM-TEAM-BD-HACK-Termux/2.1"})
    try:
        with urlopen(req,timeout=12) as r:
            return r.status,json.loads(r.read().decode() or "{}")
    except HTTPError as e:
        try: return e.code,json.loads(e.read().decode() or "{}")
        except Exception: return e.code,{"error":"HTTP "+str(e.code)}
    except (URLError,TimeoutError):
        return 0,{"error":"Network unavailable; reconnecting"}

def dashboard():
    while True:
        code,data=get_signal()
        sig=data.get("signal") or {}
        if code==200:
            period=sig.get("period_id") or "—"
            prediction=str(sig.get("prediction") or "WAITING FOR SIGNAL").upper()
            confidence=sig.get("confidence") or "Awaiting website signal"
            status=G+"● CONNECTED"+R
            error=""
        else:
            period="—"; prediction="WAITING FOR SIGNAL"; confidence="Waiting for website API"
            status=Y+"● RECONNECTING"+R; error=data.get("error","")
        clear()
        print(C+"\033[1m"+"╔"+"═"*44+"╗")
        print("║"+"SM TEAM BD HACK".center(44)+"║")
        print("╚"+"═"*44+"╝"+R)
        print(" "+status+"                         "+DIM+"LIVE"+R)
        print(B+"\n          ┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓")
        print("          ┃       NEXT SIGNAL        ┃")
        print("          ┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛"+R)
        print("\n          "+DIM+"PERIOD"+R+"\n          "+W+"\033[1m"+str(period)+R)
        col=G if prediction=="BIG" else Y
        print("\n          "+DIM+"PREDICTION"+R+"\n          "+col+"\033[1m"+prediction+R)
        print("\n          "+DIM+"CONFIDENCE"+R+"\n          "+M+str(confidence)+R)
        if sig.get("status"): print("\n          "+DIM+"STATUS: "+str(sig["status"]).upper()+R)
        if error: print("\n "+Y+str(error)+R)
        print(C+"\n"+"─"*46+R)
        print(DIM+"  Refreshing every 30 seconds | CTRL+C to exit"+R)
        time.sleep(POLL)

def main():
    try: login(); dashboard()
    except KeyboardInterrupt: print("\n"+C+"SM TEAM BD HACK closed."+R)

if __name__=="__main__": main()
