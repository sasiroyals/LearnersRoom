# Rolling back to the release before Phase 1 (d0f4f8b)

Phase 1 (LR-SEC-002) took passwords off the profiles that live on one browser. On its first load the new release:

1. writes `lr.bak.profiles.1` once: `{v: 1, at, from, users: {<id>: {name, created}}, session}`. It holds the profile
   list and who was signed in. It never holds a password hash or salt;
2. rewrites `lr.users` without `hash` and `salt` (ids, names and creation times stay);
3. sets `lr.schema = "2"`.

Saved work is not touched: it stays in the plain keys for whoever is signed in and in `lr.acct.<id>` for the others.
If `lr.users` is later lost or unreadable, the next load rebuilds it from the backup (`migrate()` in `src/js/10-auth.js`).

## Why a reader is needed

The old build checks `u.hash === sha256(salt + ':' + password)` when someone logs in. A migrated profile has no hash, so
the plain old build can still show the learner who was signed in when it was deployed, but once that learner logs
out, nobody can log back in to any migrated profile. Their work stays in the browser, unreachable.
`tests/e2e/check_profile_migration.cjs` proves this on storage captured from the real d0f4f8b build.

## The reader

`d0f4f8b-profile-reader.patch` is a 27-line change to that build's `src/js/10-auth.js`:

- a profile with no `hash` opens with the first password typed, and that password becomes its password again (that
  release's own SHA-256 scheme; nothing older is brought back). After that, a wrong password is refused;
- parking and bringing back work covers every learner key, not only that release's sync list. Without that, work
  saved by later modules (SQL, NoSQL, ML, Tony...) would be dropped when a profile logs in;
- guest work that the newer release parked in `lr.acct.~guest` comes back when nobody is signed in.

To roll back with it:

```
git worktree add /tmp/rollback d0f4f8b
cd /tmp/rollback && git apply /path/to/repo/tools/rollback/d0f4f8b-profile-reader.patch && python3 build.py
```

Then deploy that `index.html` the same way as any release. This is a deploy, so it needs the owner's go.

## Checked

`OLD_HTML=<plain d0f4f8b build> ROLLBACK_HTML=<patched build> node tests/e2e/check_profile_migration.cjs` uses the four
captured stores in `tests/fixtures/d0f4f8b-storage`:

- one account;
- two accounts;
- one account plus guest work;
- an account whose email is also a Google account.

For each store it migrates, then checks the backup, restore and profile switching. It then loads the migrated storage
into the plain and the patched old build. The plain build refuses every migrated profile. The patched build opens all
of them, refuses a wrong password afterwards, and brings the work back.

The Google case is step 10b of `tests/e2e/check_accounts.cjs`. Signing in with Google under the same email moves the
old account's work into the Google account and removes the profile from this browser's list.

`tools/capture_old_storage.cjs` re-captures the fixtures from a d0f4f8b build. The passwords in it are throwaway test
values.

## Limits

- A profile that moved to Google sign-in is still named in the backup. If `lr.users` is later lost, it comes back as an
  empty profile. Its work is safe in the Google account.
- Under the reader, anyone at the browser can claim a migrated profile by typing a password first. That is no weaker
  than the current release, where profiles have no password at all.
