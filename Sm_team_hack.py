#!/usr/bin/env python3
# SM TEAM BD HACK - Native Termux terminal dashboard
# Website API is the sole source of authentication and signal data.

import json
import os
import sys
import time
import getpass
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

API_BASE = "https://sm-team-hack-test-api.mdmubinsardar615.workers.dev"
POLL_SECONDS = 3

RESET = "\033[0m"
CYAN = "\033[96m"
BLUE = "\033[94m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
DIM = "\033[2m"

def clear():
    os.system("clear" if os.name != "nt" else "cls")

def line(ch="─", width=42):
    return ch * width

def api_request(path, method="GET", payload=None, token=None):
    headers = {"Accept": "application/json", "User-Agent": "SM-TEAM-HACK-Termux/1.0"}
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    req = Request(API_BASE + path, data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=15) as response:
            raw = response.read().decode("utf-8", errors="replace")
            return response.status, json.loads(raw) if raw else {}
    except HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            return e.code, json.loads(raw) if raw else {}
        except Exception:
            return e.code, {"error": raw or "Request failed"}
    except (URLError, TimeoutError) as e:
        return 0, {"error": "Network unavailable. Retrying…"}
    except Exception as e:
        return 0, {"error": str(e)}

def header():
    clear()
    print(CYAN + BOLD)
    print("╔══════════════════════════════════════════╗")
    print("║          SM TEAM BD HACK                 ║")
    print("║             LIVE SIGNAL                  ║")
    print("╚══════════════════════════════════════════╝")
    print(RESET, end="")
    print(YELLOW + "  Welcome to SM TEAM HACK BD!" + RESET)
    print(DIM + "  Always follow your six-step strategy." + RESET)
    print(line())

def login():
    while True:
        header()
        print(BOLD + "\n  MEMBER LOGIN" + RESET)
        try:
            password = getpass.getpass("\n  Enter member password: ")
        except (EOFError, KeyboardInterrupt):
            print("\n  Exiting.")
            sys.exit(0)
        if not password:
            print(RED + "\n  Password is required." + RESET)
            time.sleep(1.2)
            continue
        status, data = api_request(
            "/api/login", "POST",
            {"password": password, "device": {
                "name": "Termux companion",
                "platform": "Android / Termux"
            }}
        )
        if status == 200 and data.get("token") and data.get("role") == "member":
            return data["token"]
        message = data.get("error") or data.get("message") or "Login failed. Check the member password."
        print(RED + "\n  " + str(message) + RESET)
        time.sleep(1.8)

def show_dashboard(token):
    last_snapshot = None
    while True:
        status, data = api_request("/api/member/summary", token=token)
        if status == 401 or status == 403:
            print(RED + "\n  Session expired or access denied." + RESET)
            time.sleep(2)
            return "login"
        if status == 200:
            signal = data.get("signal") or None
            period = data.get("nextPeriod") or (signal or {}).get("period_id") or "—"
            prediction = (signal or {}).get("prediction")
            confidence = (signal or {}).get("confidence")
            signal_status = (signal or {}).get("status")
            if not prediction:
                prediction = "WAITING FOR SIGNAL"
                confidence = "Awaiting website signal"
                signal_status = ""
            else:
                prediction = str(prediction).upper()
                confidence = confidence or "Not provided by website"
            connection = GREEN + "● CONNECTED" + RESET
            error = ""
        else:
            period = "—"
            prediction = "WAITING FOR SIGNAL"
            confidence = "Waiting for website connection…"
            signal_status = ""
            connection = YELLOW + "● RECONNECTING" + RESET
            error = data.get("error", "")

        snapshot = (period, prediction, confidence, signal_status, connection, error)
        if snapshot != last_snapshot:
            header()
            print(BOLD + "\n  " + connection + RESET)
            print("\n" + BLUE + BOLD + "  ┌────────── NEXT SIGNAL ──────────┐" + RESET)
            print("  │")
            print("  │  PERIOD")
            print("  │  " + BOLD + str(period) + RESET)
            print("  │")
            if prediction in ("BIG", "SMALL"):
                color = GREEN if prediction == "BIG" else YELLOW
                print("  │  " + color + BOLD + "       " + prediction + RESET)
            else:
                print("  │  " + YELLOW + BOLD + "  " + str(prediction) + RESET)
            print("  │")
            print("  │  CONFIDENCE")
            print("  │  " + str(confidence))
            if signal_status:
                print("  │  STATUS: " + str(signal_status).upper())
            print("  │")
            print(BLUE + BOLD + "  └─────────────────────────────────┘" + RESET)
            if error:
                print(YELLOW + "\n  " + str(error) + RESET)
            print(DIM + "\n  Refreshing automatically every 3 seconds.")
            print("  Press CTRL+C to exit." + RESET)
            print(line())
            print("  Reminder: Do not be greedy. Play with discipline.")
            print("  Signals are not guaranteed. Use your own judgment.")
            last_snapshot = snapshot
        time.sleep(POLL_SECONDS)

def main():
    try:
        while True:
            token = login()
            result = show_dashboard(token)
            if result != "login":
                break
    except KeyboardInterrupt:
        print("\n\n  " + CYAN + "SM TEAM BD HACK stopped." + RESET)
    except Exception as e:
        print("\n  " + RED + "Error: " + str(e) + RESET)

if __name__ == "__main__":
    main()
