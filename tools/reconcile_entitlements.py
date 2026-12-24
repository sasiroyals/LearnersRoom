#!/usr/bin/env python3
"""Purchase reconciliation (Phase 5, launch brief Part G 29: customer entitlement reconciliation).

Compares what Paddle says was paid with who has Full Access in the learners table, and lists every mismatch:

  missing_access          paid (Paddle: completed), the site made the checkout (TXN#), but the account has no Full Access
                          -> the webhook was lost or failed. --apply grants it (the same record the webhook writes).
  unknown_transaction     paid, but this site never made that checkout (no TXN#): investigate by hand, never granted.
  access_without_payment  Full Access whose source transaction is not completed in Paddle (refunded, never paid, or
                          made by hand): investigate by hand, never removed by this tool.
  refunded_with_access    the site marked the transaction refunded or charged back, yet Full Access is still there.

Read-only unless --apply, and --apply only ever adds the missing_access records. Prints JSON; no emails or names
(Paddle's customer details are not read).

  python3 tools/reconcile_entitlements.py --table <TableName output of learnersroom-accounts> --paddle-env sandbox
      (Paddle API key from PADDLE_API_KEY, or from the learnersroom/paddle secret with --secret)
  python3 tools/reconcile_entitlements.py --table T --paddle-json transactions.json     (a saved list, for tests)
"""
import argparse
import json
import os
import sys
import time
import urllib.parse
import urllib.request

import boto3

API = {"sandbox": "https://sandbox-api.paddle.com", "production": "https://api.paddle.com"}


def paddle_completed(env, key):
    """every completed transaction id, following Paddle's cursor pagination"""
    out, url = [], API[env] + "/transactions?" + urllib.parse.urlencode({"status": "completed", "per_page": 200})
    while url:
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + key})
        with urllib.request.urlopen(req, timeout=20) as r:
            body = json.load(r)
        out += [t["id"] for t in body.get("data", [])]
        meta = (body.get("meta") or {}).get("pagination") or {}
        url = meta.get("next") if meta.get("has_more") else None
        if url and not url.startswith(API[env] + "/"):   # the key is only ever sent to Paddle's own API host
            raise SystemExit("refusing to follow a next page outside " + API[env])
    return out


def scan(table, prefix_pk, sk=None):
    items, kw = [], {}
    while True:
        r = table.scan(**kw)
        items += [i for i in r["Items"] if i["pk"].startswith(prefix_pk) and (sk is None or i["sk"] == sk)]
        if "LastEvaluatedKey" not in r:
            return items
        kw["ExclusiveStartKey"] = r["LastEvaluatedKey"]


def reconcile(table, paid_ids, env="sandbox"):
    """env: the Paddle environment paid_ids came from; the other environment's records are not looked at"""
    paid = set(paid_ids)
    txns = {i["pk"][4:]: i for i in scan(table, "TXN#", "TXN") if i["env"] == env}
    ents = {i["pk"][5:]: i for i in scan(table, "USER#", "ENT#full_access") if i.get("env") == env}
    by_source = {e.get("source"): account for account, e in ents.items()}
    R = {"missing_access": [], "unknown_transaction": [], "access_without_payment": [], "refunded_with_access": [], "ok": 0}
    for t in sorted(paid):
        rec = txns.get(t)
        if not rec:
            R["unknown_transaction"].append({"txn": t})
        elif rec.get("state") in ("refunded", "chargeback"):
            if rec["account"] in ents and ents[rec["account"]].get("source") == t:
                R["refunded_with_access"].append({"txn": t, "account": rec["account"]})
        elif rec["account"] in ents:
            R["ok"] += 1
        else:
            R["missing_access"].append({"txn": t, "account": rec["account"], "env": rec["env"]})
    for src, account in sorted(by_source.items(), key=lambda x: str(x[0])):
        if src not in paid:
            R["access_without_payment"].append({"account": account, "source": src})
    return R


def apply(table, R):
    for m in R["missing_access"]:
        table.put_item(Item={"pk": "USER#" + m["account"], "sk": "ENT#full_access", "level": "full", "since": int(time.time() * 1000),
                             "source": m["txn"], "env": m["env"], "restored_by": "reconcile"})
    return len(R["missing_access"])


def main(argv=None):
    a = argparse.ArgumentParser()
    a.add_argument("--table", required=True)
    a.add_argument("--paddle-env", choices=list(API), default="sandbox")
    a.add_argument("--paddle-json", help="a JSON list of completed transaction ids (instead of asking Paddle)")
    a.add_argument("--secret", help="Secrets Manager secret holding api_key (default: PADDLE_API_KEY)")
    a.add_argument("--apply", action="store_true", help="grant the missing_access records (nothing else is changed)")
    o = a.parse_args(argv)
    table = boto3.resource("dynamodb").Table(o.table)
    if o.paddle_json:
        paid = json.load(open(o.paddle_json))
    else:
        key = os.environ.get("PADDLE_API_KEY")
        if o.secret:
            key = json.loads(boto3.client("secretsmanager").get_secret_value(SecretId=o.secret)["SecretString"])["api_key"]
        if not key:
            sys.exit("set PADDLE_API_KEY or --secret")
        paid = paddle_completed(o.paddle_env, key)
    R = reconcile(table, paid, o.paddle_env)
    if o.apply:
        R["granted"] = apply(table, R)
    print(json.dumps(R, indent=1, sort_keys=True, default=str))
    return 1 if any(R[k] for k in ("missing_access", "unknown_transaction", "access_without_payment", "refunded_with_access")) and not o.apply else 0


if __name__ == "__main__":
    sys.exit(main())
