"""The DynamoDB model (src/js/40-nosql-2-dynamo.js) against moto, an open-source AWS emulator.

Random puts, conditional writes, updates, transactions, queries (key conditions, filters, Limit, both directions,
on the table and on a GSI and an LSI) and scans; every result and count must match.
Run: python3 tests/nosql/check_dynamo.py
"""
import json, random, subprocess
from decimal import Decimal
from pathlib import Path
import boto3
from moto import mock_aws

ROOT = Path(__file__).resolve().parents[2]

def dec(v):
    if isinstance(v, float) or isinstance(v, int) and not isinstance(v, bool): return Decimal(str(v))
    if isinstance(v, dict): return {k: dec(x) for k, x in v.items()}
    if isinstance(v, list): return [dec(x) for x in v]
    return v

def undec(v):
    if isinstance(v, Decimal): return int(v) if v == v.to_integral_value() else float(v)
    if isinstance(v, dict): return {k: undec(x) for k, x in v.items()}
    if isinstance(v, list): return [undec(x) for x in v]
    return v

def gen(rng):
    users = ["u1", "u2", "u3"]; kinds = ["ORDER#", "PROFILE", "ADDR#"]
    def sk(): k = rng.choice(kinds); return k if k == "PROFILE" else k + str(rng.randint(1, 30)).zfill(3)
    def item():
        it = {"pk": rng.choice(users), "sk": sk(), "amt": rng.randint(0, 500), "status": rng.choice(["NEW", "PAID", "SHIPPED"])}
        if rng.random() < .6: it["gsi1pk"] = it["status"]; it["created"] = "2025-0%d-%02d" % (rng.randint(1, 9), rng.randint(1, 28))
        if rng.random() < .3: it["tags"] = [rng.choice(["a", "b"])]
        return it
    ops = []
    for _ in range(rng.randint(20, 60)):
        r = rng.random()
        if r < .45:
            o = {"op": "put", "item": item()}
            if rng.random() < .3:
                c = rng.choice(["attribute_not_exists(pk)", "attribute_exists(sk)", "#s = :s"])
                o["args"] = {"ConditionExpression": c}
                if "#s" in c: o["args"].update({"ExpressionAttributeNames": {"#s": "status"}, "ExpressionAttributeValues": {":s": "NEW"}})
            ops.append(o)
        elif r < .6:
            key = {"pk": rng.choice(users), "sk": sk()}
            ue = rng.choice(["SET amt = amt + :n", "SET #s = :s", "ADD amt :n", "SET amt = if_not_exists(amt, :n)", "REMOVE gsi1pk", "SET tags = list_append(if_not_exists(tags, :e), :l)", "SET status = :s"])
            vals = {}
            if ":n" in ue: vals[":n"] = rng.randint(1, 9)
            if ":s" in ue: vals[":s"] = rng.choice(["PAID", "SHIPPED"])
            if ":e" in ue: vals[":e"] = []; vals[":l"] = ["z"]
            args = {"UpdateExpression": ue, "ReturnValues": "ALL_NEW"}
            if "#s" in ue: args["ExpressionAttributeNames"] = {"#s": "status"}
            if rng.random() < .4: args["ConditionExpression"] = "attribute_exists(pk)"
            if vals: args["ExpressionAttributeValues"] = vals
            ops.append({"op": "update", "key": key, "args": args})
        elif r < .65:
            ops.append({"op": "delete", "key": {"pk": rng.choice(users), "sk": sk()}})
        elif r < .7:
            a = [{"Put": {"Item": item(), "ConditionExpression": "attribute_not_exists(pk)"}}, {"Update": {"Key": {"pk": rng.choice(users), "sk": "PROFILE"}, "UpdateExpression": "SET amt = :z", "ExpressionAttributeValues": {":z": 1}, "ConditionExpression": "attribute_exists(pk)"}}]
            if json.dumps(a[0]["Put"]["Item"]["pk"]) + a[0]["Put"]["Item"]["sk"] != json.dumps(a[1]["Update"]["Key"]["pk"]) + "PROFILE": ops.append({"op": "tx", "actions": a})
        elif r < .75:
            ops.append({"op": "get", "key": {"pk": rng.choice(users), "sk": sk()}, "args": {"ConsistentRead": True}})
        elif r < .93:
            idx = rng.choice([None, None, "byStatus", "byTotal"])
            if idx == "byStatus":
                args = {"IndexName": "byStatus", "KeyConditionExpression": "gsi1pk = :p" + rng.choice(["", " AND created > :c", " AND begins_with(created, :b)", " AND created BETWEEN :c AND :d"]), "ExpressionAttributeValues": {":p": rng.choice(["NEW", "PAID", "SHIPPED"])}}
            elif idx == "byTotal":
                args = {"IndexName": "byTotal", "KeyConditionExpression": "pk = :p" + rng.choice(["", " AND amt > :t", " AND amt BETWEEN :t AND :u"]), "ExpressionAttributeValues": {":p": rng.choice(users)}}
            else:
                args = {"KeyConditionExpression": "pk = :p" + rng.choice(["", " AND begins_with(sk, :b)", " AND sk > :c", " AND sk <= :c", " AND sk BETWEEN :c AND :d"]), "ExpressionAttributeValues": {":p": rng.choice(users)}}
            kc = args["KeyConditionExpression"]
            if ":b" in kc: args["ExpressionAttributeValues"][":b"] = rng.choice(["ORDER#", "ADDR#", "2025-0", "PRO"])
            if ":c" in kc: args["ExpressionAttributeValues"][":c"] = rng.choice(["ORDER#010", "2025-03", "ADDR#005", "P"])
            if ":d" in kc: args["ExpressionAttributeValues"][":d"] = rng.choice(["ORDER#020", "2025-07", "Z"])
            if ":t" in kc: args["ExpressionAttributeValues"][":t"] = rng.randint(0, 250)
            if ":u" in kc: args["ExpressionAttributeValues"][":u"] = rng.randint(250, 500)
            if rng.random() < .4: args["FilterExpression"] = rng.choice(["amt > :f", "#s IN (:x, :y)", "attribute_exists(tags)", "NOT contains(tags, :tg)"]); 
            fe = args.get("FilterExpression", "")
            if ":f" in fe: args["ExpressionAttributeValues"][":f"] = rng.randint(0, 500)
            if "#s" in fe: args["ExpressionAttributeNames"] = {"#s": "status"}; args["ExpressionAttributeValues"].update({":x": "NEW", ":y": "PAID"})
            if ":tg" in fe: args["ExpressionAttributeValues"][":tg"] = "a"
            if rng.random() < .3: args["ScanIndexForward"] = False
            if rng.random() < .3: args["Limit"] = rng.randint(1, 4)
            ops.append({"op": "query", "args": args})
        else:
            args = {}
            if rng.random() < .6: args = {"FilterExpression": "amt BETWEEN :a AND :b", "ExpressionAttributeValues": {":a": 100, ":b": 300}}
            ops.append({"op": "scan", "args": args})
    return ops

SCHEMA = {"name": "Shop", "pk": "pk", "sk": "sk", "gsi": [{"name": "byStatus", "pk": "gsi1pk", "sk": "created"}], "lsi": [{"name": "byTotal", "sk": "amt"}]}

def run_moto(ops):
    db = boto3.resource("dynamodb", region_name="us-east-1")
    t = db.create_table(TableName="Shop", KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
        AttributeDefinitions=[{"AttributeName": a, "AttributeType": ty} for a, ty in [("pk", "S"), ("sk", "S"), ("gsi1pk", "S"), ("created", "S"), ("amt", "N")]],
        GlobalSecondaryIndexes=[{"IndexName": "byStatus", "KeySchema": [{"AttributeName": "gsi1pk", "KeyType": "HASH"}, {"AttributeName": "created", "KeyType": "RANGE"}], "Projection": {"ProjectionType": "ALL"}}],
        LocalSecondaryIndexes=[{"IndexName": "byTotal", "KeySchema": [{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "amt", "KeyType": "RANGE"}], "Projection": {"ProjectionType": "ALL"}}],
        BillingMode="PAY_PER_REQUEST")
    client = db.meta.client
    out = []
    for o in ops:
        try:
            if o["op"] == "put": t.put_item(Item=dec(o["item"]), **dec(o.get("args", {}))); out.append({"ok": True})
            elif o["op"] == "update": r = t.update_item(Key=o["key"], **dec(o["args"])); out.append({"ok": True, "attrs": undec(r.get("Attributes"))})
            elif o["op"] == "delete": t.delete_item(Key=o["key"]); out.append({"ok": True})
            elif o["op"] == "get": r = t.get_item(Key=o["key"], **o["args"]); out.append({"item": undec(r.get("Item"))})
            elif o["op"] == "tx":
                acts = []
                for a in o["actions"]:
                    k, x = next(iter(a.items())); x = dict(x); x["TableName"] = "Shop"; acts.append({k: dec(x)})
                client.transact_write_items(TransactItems=acts); out.append({"ok": True})
            else:
                a = dec(o["args"]); a["Limit"] = o["args"]["Limit"] if "Limit" in o["args"] else None; a = {k: v for k, v in a.items() if v is not None}; r = getattr(t, o["op"])(**a)
                out.append({"items": undec(r["Items"]), "count": r["Count"], "scanned": r["ScannedCount"], "lek": undec(r.get("LastEvaluatedKey"))})
        except client.exceptions.ConditionalCheckFailedException: out.append({"err": "ConditionalCheckFailedException"})
        except client.exceptions.TransactionCanceledException: out.append({"err": "TransactionCanceledException"})
        except client.exceptions.ClientError as e: out.append({"err": e.response["Error"]["Code"]})
    t.delete()
    return out

def main():
    rng = random.Random(77)
    n = 0
    with mock_aws():
        for case in range(60):
            ops = gen(rng)
            model = json.loads(subprocess.run(["node", str(ROOT / "tests/nosql/dynamo_model_run.cjs")], input=json.dumps({"schema": SCHEMA, "ops": ops}), capture_output=True, text=True, check=True).stdout)
            real = run_moto(ops)
            for o, a, b in zip(ops, real, model):
                if o["op"] == "scan":
                    # scans come back in partition order, which differs between engines: compare as sets
                    a = dict(a, items=sorted(a["items"], key=json.dumps)); b = dict(b, items=sorted(b["items"], key=json.dumps)); a.pop("lek"); b.pop("lek")
                if o["op"] == "query" and a.get("lek") is None and b.get("scanned") == o["args"].get("Limit"):
                    # moto sometimes leaves out LastEvaluatedKey when a query stops at Limit on its very last item;
                    # DynamoDB returns one whenever Limit is reached (the next page is then empty), as the model does
                    b = dict(b, lek=None)
                assert json.loads(json.dumps(a, sort_keys=True)) == json.loads(json.dumps(b, sort_keys=True)), f"case {case}: {o}\nmoto  {a}\nmodel {b}"
                n += 1
    print(f"dynamodb model: {n} results match moto")

if __name__ == "__main__":
    main()
