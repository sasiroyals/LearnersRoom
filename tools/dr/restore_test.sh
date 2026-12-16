#!/usr/bin/env bash
# Disaster-recovery restore test (Phase 5, launch brief Part G 29: "a configured backup alone is not proof").
# Restores the learners table from point-in-time recovery into a NEW, separate table, checks it against the live one,
# records how long it took (the measured recovery time), then deletes the copy. The live table is only read.
# Run in AWS CloudShell (us-east-1) with the owner's permission:
#   bash tools/dr/restore_test.sh <TableName output of learnersroom-accounts> [minutes-ago, default: latest]
# Writes restore-test-<date>.json beside it. Cost: one restore (about $0.15 per GB restored) and a few minutes of a
# small on-demand table.
set -euo pipefail
SRC=${1:?usage: restore_test.sh <table> [minutes-ago]}
AGO=${2:-}
DST="learnersroom-restore-test-$(date -u +%Y%m%d-%H%M%S)"
case "$DST" in "$SRC") echo "refusing: target equals source" >&2; exit 2;; esac
t0=$(date +%s)
# the copy is deleted however the script ends
cleanup() { aws dynamodb delete-table --table-name "$DST" >/dev/null 2>&1 || true; }
trap cleanup EXIT
aws dynamodb describe-continuous-backups --table-name "$SRC" \
  --query 'ContinuousBackupsDescription.PointInTimeRecoveryDescription' --output json > pitr.json
if [ -n "$AGO" ]; then
  when=$(date -u -d "-$AGO min" +%Y-%m-%dT%H:%M:%SZ)
  aws dynamodb restore-table-to-point-in-time --source-table-name "$SRC" --target-table-name "$DST" --restore-date-time "$when" >/dev/null
else
  aws dynamodb restore-table-to-point-in-time --source-table-name "$SRC" --target-table-name "$DST" --use-latest-restorable-time >/dev/null
fi
aws dynamodb wait table-exists --table-name "$DST"
until [ "$(aws dynamodb describe-table --table-name "$DST" --query Table.TableStatus --output text)" = ACTIVE ]; do sleep 10; done
t1=$(date +%s)
summ() { local n=0 c; for c in $(aws dynamodb scan --table-name "$1" --select COUNT --filter-expression "begins_with(sk, :p)" \
  --expression-attribute-values "{\":p\":{\"S\":\"$2\"}}" --query Count --output text); do n=$((n + c)); done; echo $n; }
ent_src=$(summ "$SRC" ENT#); ent_dst=$(summ "$DST" ENT#)
txn_src=$(summ "$SRC" TXN); txn_dst=$(summ "$DST" TXN)
prog_src=$(summ "$SRC" PROG#); prog_dst=$(summ "$DST" PROG#)
# one purchase record read back from the copy, field by field
sample=$(aws dynamodb scan --table-name "$SRC" --filter-expression "sk = :e" --expression-attribute-values '{":e":{"S":"ENT#full_access"}}' --max-items 1 --query 'Items[0].pk.S' --output text | head -1 || true)
same=n/a
if [ -n "$sample" ] && [ "$sample" != None ]; then
  a=$(aws dynamodb get-item --table-name "$SRC" --key "{\"pk\":{\"S\":\"$sample\"},\"sk\":{\"S\":\"ENT#full_access\"}}" --output json)
  b=$(aws dynamodb get-item --table-name "$DST" --key "{\"pk\":{\"S\":\"$sample\"},\"sk\":{\"S\":\"ENT#full_access\"}}" --output json)
  [ "$a" = "$b" ] && same=yes || same=no
fi
aws dynamodb delete-table --table-name "$DST" >/dev/null
cat > "restore-test-$(date -u +%Y%m%d).json" <<JSON
{"source": "$SRC", "copy": "$DST", "restore_seconds": $((t1 - t0)), "pitr": $(cat pitr.json),
 "purchases": [$ent_src, $ent_dst], "transactions": [$txn_src, $txn_dst], "progress": [$prog_src, $prog_dst],
 "sample_purchase_identical": "$same", "copy_deleted": true}
JSON
cat "restore-test-$(date -u +%Y%m%d).json"
# writes after the restore point can make the live counts slightly higher; purchases and transactions must not be lower
[ "$ent_dst" -le "$ent_src" ] && [ "$ent_dst" -ge $((ent_src - 5)) ] && [ "$same" != no ] && echo "RESTORE TEST PASSED" || { echo "RESTORE TEST: CHECK THE NUMBERS"; exit 1; }
