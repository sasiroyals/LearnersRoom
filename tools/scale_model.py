"""Capacity and monthly cost model for Learners Room at 100 .. 10 million registered learners (Phase 2 B11).

    python tools/scale_model.py            the table in docs/phase2/scalability.md (Markdown)
    python tools/scale_model.py --dau 0.05 the same at another daily-active share (sensitivity)

MODELLED, not load-tested. Every assumption is a named constant below, so it can be argued with and changed. AWS
list prices are US East (N. Virginia), read on the dates given, after free tiers that renew monthly. The account and
sync API are not live yet (accounts are off): their rows show what they would cost once switched on.
"""
import argparse

# ---------- learner behaviour (assumptions) ----------
DAU_SHARE = 0.10            # daily active / registered
SESSIONS_PER_DAU = 1.2
SESSION_MIN = 25
PEAK_FACTOR = 3.0           # busiest hour vs the daily average
MAU_SHARE = 0.35            # monthly active / registered
SIGNED_IN = 0.60            # share of active learners signed in with Google once accounts are on
FIRST_VISIT = 0.20          # sessions on a cold cache (new browser or after a deploy changed what they use)
# What a session fetches from the CDN. Phase 2B measured (tools/nav_timings.cjs, Lighthouse network requests, phone
# profile, 2026-12-11): Home cold 247 KB in 5 requests; switching to a track adds 252 KB on average (15 tracks) in
# about 24 requests (the shell, the track's chunks and the opened lesson's own bundle). Phase 2 measured 268 KB + 315 KB
# in 5 + 4 requests (its model assumed 0.90 MB and 18). A returning session revalidates index.html and fetches only the
# lessons it has not opened before (about 4, 10-30 KB each). `--release p2` prints the Phase 2 assumptions.
RELEASES = {"p2": (0.90, 0.06, 18, 4), "p2b": (0.50, 0.08, 30, 8)}
MB_FIRST, MB_RETURN, REQ_FIRST, REQ_RETURN = RELEASES["p2b"]   # compressed MB and CDN requests: cold / returning session
PYODIDE_MB, PYODIDE_SHARE = 4.7, 0.05   # the judge runtime, once per browser per version
API_PER_SESSION = 8         # session refresh, progress read, ~6 debounced progress writes (signed-in only)
WRU_PER_WRITE, RRU_PER_READ = 5, 10
KB_PER_LEARNER = 50         # progress items stored per signed-in learner
LAMBDA_GBS = 0.25 * 0.1     # 256 MB for 100 ms per API call
# where learners are (assumption) -> CloudFront price per GB in that region (first 10 TB)
GEO = {"US/Canada": (0.30, 0.085), "India": (0.30, 0.109), "Europe": (0.15, 0.085), "Pakistan (served from Middle East/India)": (0.08, 0.110),
       "SE Asia": (0.07, 0.120), "Australia/NZ": (0.05, 0.114), "South America": (0.05, 0.110)}

# ---------- AWS list prices (US East, USD) ----------
CF_FREE_GB, CF_FREE_REQ = 1024, 10_000_000                       # CloudFront always-free, per month (read 2026-12-10)
CF_PER_10K_REQ = 0.0110                                          # blended HTTPS request price (0.010 .. 0.022)
API_PER_M = 1.00                                                 # API Gateway HTTP API, first 300 M (read 2026-12-08)
LAMBDA_PER_M, LAMBDA_PER_GBS = 0.20, 0.0000133334                # Arm (read 2026-12-09); free 1 M req + 400k GB-s
LAMBDA_FREE_REQ, LAMBDA_FREE_GBS = 1_000_000, 400_000
DDB_WRU_M, DDB_RRU_M, DDB_GB, DDB_FREE_GB = 0.625, 0.125, 0.25, 25   # on-demand (read 2026-12-10)
COGNITO_FREE, COGNITO_T1, COGNITO_T2 = 10_000, 0.0055, 0.0046    # Lite, social sign-in, per MAU (read 2026-12-10)
S3_SITE = 0.05                                                   # the site's files in S3 (about 60 MB with old bundles)


def model(n, dau_share=DAU_SHARE):
    dau = n * dau_share
    sessions = dau * SESSIONS_PER_DAU * 30
    peak = dau * SESSIONS_PER_DAU * SESSION_MIN / (24 * 60) * PEAK_FACTOR
    mb = FIRST_VISIT * MB_FIRST + (1 - FIRST_VISIT) * MB_RETURN + PYODIDE_SHARE * PYODIDE_MB
    gb = sessions * mb / 1024
    req = sessions * (FIRST_VISIT * REQ_FIRST + (1 - FIRST_VISIT) * REQ_RETURN)
    price_gb = sum(s * p for s, p in GEO.values())
    cdn = max(0, gb - CF_FREE_GB) * price_gb + max(0, req - CF_FREE_REQ) / 10_000 * CF_PER_10K_REQ
    calls = sessions * SIGNED_IN * API_PER_SESSION
    peak_rps = peak * SIGNED_IN * API_PER_SESSION / (SESSION_MIN * 60)
    api = calls / 1e6 * API_PER_M
    lam = max(0, calls - LAMBDA_FREE_REQ) / 1e6 * LAMBDA_PER_M + max(0, calls * LAMBDA_GBS - LAMBDA_FREE_GBS) * LAMBDA_PER_GBS
    writes = calls * 6 / API_PER_SESSION
    reads = calls * 1 / API_PER_SESSION
    ddb_gb = n * SIGNED_IN * KB_PER_LEARNER / 1024 / 1024
    ddb = writes * WRU_PER_WRITE / 1e6 * DDB_WRU_M + reads * RRU_PER_READ / 1e6 * DDB_RRU_M + max(0, ddb_gb - DDB_FREE_GB) * DDB_GB
    mau = n * MAU_SHARE * SIGNED_IN
    billable = max(0, mau - COGNITO_FREE)
    cog = min(billable, 90_000) * COGNITO_T1 + max(0, billable - 90_000) * COGNITO_T2
    return dict(n=n, dau=dau, peak=peak, sessions=sessions, gb=gb, req=req, cdn=cdn + S3_SITE, peak_rps=peak_rps,
                calls=calls, accounts=api + lam + ddb + cog, cog=cog, ddb_gb=ddb_gb, mau=mau)


def fmt(x):
    return f"{x:,.0f}" if x >= 10 else f"{x:,.1f}" if x >= 1 else f"{x:.2f}"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--dau", type=float, default=DAU_SHARE)
    ap.add_argument("--release", choices=sorted(RELEASES), default="p2b")
    a = ap.parse_args(argv)
    global MB_FIRST, MB_RETURN, REQ_FIRST, REQ_RETURN
    MB_FIRST, MB_RETURN, REQ_FIRST, REQ_RETURN = RELEASES[a.release]
    rows = [model(n, a.dau) for n in (100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000)]
    print(f"Release {a.release}: {MB_FIRST} MB / {REQ_FIRST} requests per cold session, {MB_RETURN} MB / {REQ_RETURN} per returning one\n")
    print(f"| Registered | Daily active ({a.dau:.0%}) | Peak concurrent | Sessions / month | CDN out / month | CDN requests / month | Site cost / month | "
          "API calls / month (peak per s) | Accounts + sync cost / month (when on) | Of which Cognito |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    for r in rows:
        print(f"| {r['n']:,} | {fmt(r['dau'])} | {fmt(r['peak'])} | {fmt(r['sessions'])} | {fmt(r['gb'])} GB | {fmt(r['req'])} | ${fmt(r['cdn'])} | "
              f"{fmt(r['calls'])} ({fmt(r['peak_rps'])}) | ${fmt(r['accounts'])} | ${fmt(r['cog'])} |")


if __name__ == "__main__":
    main()
