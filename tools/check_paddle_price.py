#!/usr/bin/env python3
"""Is the Paddle price what the site says it is? Used by infra/aws/golive.sh before it saves any Paddle key.

  LR_KEY=<Paddle API key> python3 tools/check_paddle_price.py sandbox|production pri_... content/plan.json

Checks the amount and currency against content/plan.json (the one place the site's price is written), that it is a
one-time price, and that it is active. The key is read from the environment, sent only to Paddle and never printed."""
import json
import os
import sys
import urllib.error
import urllib.request

API = {"sandbox": "https://sandbox-api.paddle.com", "production": "https://api.paddle.com"}


def problems(price, plan):
    unit, out = price.get("unit_price") or {}, []
    want = str(round(float(plan["price"]) * 100))
    if unit.get("amount") != want or unit.get("currency_code") != plan["currency"]:
        out.append(f"the price in Paddle is {unit.get('amount')} {unit.get('currency_code')} (in cents); the site says {want} {plan['currency']}")
    if price.get("billing_cycle"):
        out.append("the price in Paddle is a subscription; Full Access is a one-time payment")
    if price.get("status") != "active":
        out.append("the price in Paddle is archived")
    return out


def main(env, price_id, plan_file):
    plan = json.load(open(plan_file, encoding="utf-8"))
    req = urllib.request.Request(f"{API[env]}/prices/{price_id}", headers={"Authorization": "Bearer " + os.environ["LR_KEY"]})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            price = json.load(r)["data"]
    except urllib.error.HTTPError as e:
        print({401: "Paddle does not accept this API key.", 403: "Paddle does not accept this API key, or it may not read prices.",
               404: "This Paddle account has no such price."}.get(e.code, f"Paddle answered {e.code}."), file=sys.stderr)
        return 1
    except urllib.error.URLError:
        print("Paddle could not be reached.", file=sys.stderr)
        return 1
    bad = problems(price, plan)
    for b in bad:
        print("Not right: " + b, file=sys.stderr)
    if not bad:
        print(f"  Paddle's price matches the site: {plan['price']} {plan['currency']}, one time.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
