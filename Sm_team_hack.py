#!/usr/bin/env python3
# SM TEAM HACK — Termux terminal dashboard
# Reads the SAME public signal API used by the website. It never generates predictions.
import json
import os
import time
import urllib.request
import urllib.error
from datetime import datetime

API_BASE = "https://sm-team-hack.akifahmmedmubinsardar.workers.dev"
SIGNAL_URL = API_BASE + "/api/public/signal"
REFRESH_SECONDS = 3

CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
WHITE = "\033[97m"
DIM = "\033[2m"
RESET = "\033[0m"
BOLD = "\033[1m"


def get_data():
    request = urllib.request.Request(
        SIGNAL_URL,
        headers={"Accept": "application/json", "User-Agent": "SM-TEAM-HACK-Termux/1.0"},
    )
    with urllib.request.urlopen(request, timeout=12) as response:
        if response.status != 200:
            raise RuntimeError("Signal API HTTP " + str(response.status))
        return json.loads(response.read().decode("utf-8"))


def clean(value, fallback="—"):
    return str(value) if value not in (None, "") else fallback


def draw(data, error=None):
    os.system("clear")
    print(CYAN + BOLD + "╔══════════════════════════════════════════════╗")
    print("║              SM TEAM HACK 🚫                ║")
    print("║             LIVE SIGNAL DASHBOARD           ║")
    print("╚══════════════════════════════════════════════╝" + RESET)
    print(WHITE + "  Updated: " + datetime.now().strftime("%Y-%m-%d %H:%M:%S") + RESET)
    print("  Source: Website shared Signal API")
    print("  " + DIM + SIGNAL_URL + RESET)
    print("─" * 48)

    if error:
        print(RED + BOLD + "  CONNECTION ERROR" + RESET)
        print("  " + str(error))
        print(YELLOW + "  Reconnecting automatically..." + RESET)
    else:
        signal = data.get("signal")
        if not signal:
            print(YELLOW + BOLD + "  WAITING FOR SIGNAL" + RESET)
            print("  No saved signal is available from the website yet.")
        else:
            prediction = clean(signal.get("prediction"), "WAITING")
            confidence = clean(signal.get("confidence"), "NORMAL").upper()
            color = GREEN if prediction.upper() == "BIG" else CYAN if prediction.upper() == "SMALL" else YELLOW
            print(BOLD + "  NEXT SIGNAL" + RESET)
            print("  Prediction : " + color + BOLD + prediction + RESET)
            print("  Period     : " + WHITE + clean(signal.get("period_id")) + RESET)
            print("  Confidence : " + YELLOW + confidence + RESET)
            print("  Status     : " + clean(signal.get("status"), "PENDING"))
            print("  Actual     : " + clean(signal.get("actual_result")))
            print("  Created    : " + clean(signal.get("created_at")))

        print("─" * 48)
        print(BOLD + "  RECENT SAVED SIGNALS" + RESET)
        items = data.get("signals") or []
        if not items:
            print("  No signal records yet.")
        for item in items[:8]:
            pred = clean(item.get("prediction"), "—")
            status = clean(item.get("status"), "PENDING")
            print("  {0:<18} {1:<7} {2}".format(clean(item.get("period_id")), pred, status))

    print("─" * 48)
    print(DIM + "  Auto refresh: every 3 seconds | Ctrl+C to exit" + RESET)


def main():
    while True:
        try:
            data = get_data()
            draw(data)
        except KeyboardInterrupt:
            print("\nSM TEAM HACK closed.")
            break
        except (urllib.error.URLError, TimeoutError, ValueError, RuntimeError, OSError) as exc:
            draw({}, error=exc)
        try:
            time.sleep(REFRESH_SECONDS)
        except KeyboardInterrupt:
            print("\nSM TEAM HACK closed.")
            break


if __name__ == "__main__":
    main()
