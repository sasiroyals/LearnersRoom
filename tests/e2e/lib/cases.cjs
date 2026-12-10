// Case-level results for suites that are expected to fail until an audit finding is fixed (Phase 2: "track existing
// expected failures at assertion/case granularity").
//
// Such a suite names every failing check as a stable case key (no measured numbers in the key, so the key stays the
// same from run to run) and prints one line per case:
//     CASE-FAIL <key>
// followed by one line that says how many cases it checked:
//     CASES-CHECKED <n>
// run_all.cjs compares the failing keys with the list in expected-failures.json:
//   - a failing key that is not listed fails the run (a new problem cannot hide behind an old marker),
//   - a listed key that now passes fails the run until it is removed from the list (fixes are recorded),
//   - a suite that exits non-zero without the CASES-CHECKED line crashed, and fails the run.
const CASE = 'CASE-FAIL ', CHECKED = 'CASES-CHECKED ';

function report(failing, checked) {
  const keys = [...new Set(failing.map(f => f.key))].sort();
  for (const k of keys) console.log(CASE + k);
  console.log(CHECKED + checked);
  return keys;
}

function parse(out) {
  const lines = out.split('\n');
  const checked = lines.filter(l => l.startsWith(CHECKED)).map(l => +l.slice(CHECKED.length)).pop();
  return { checked: checked == null ? null : checked, failing: [...new Set(lines.filter(l => l.startsWith(CASE)).map(l => l.slice(CASE.length).trim()))].sort() };
}

module.exports = { report, parse };
