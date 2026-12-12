import {
  I150
} from "./c.XDRXMGVM.js";

// src/js/gen/i150.I150.heavy.119.js
import { lrHeavy } from "lr-shell";
lrHeavy(I150, { "119": { "help": { "brute_time": "O(4ⁿ · n)", "limit": "Nested loops, one per digit, only work when the number of digits is known while writing the code. itertools.product is the general form of those loops; recursion builds the same combinations without the library.", "brute": 'from itertools import product\n\n\ndef keypad_words(digits):\n    if not digits:\n        return []\n    keys = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}\n    out = []\n    for letters in product(*[keys[d] for d in digits]):\n        out.append("".join(letters))\n    return out\n', "time_why": ["Each digit has 3 or 4 letters, so there are at most 4ⁿ words.", "Each word takes n steps to build.", "4ⁿ × n = O(4ⁿ · n)."], "space_why": ["The call stack is n deep and the current text is n letters: O(n), besides the answer."] }, "java": `    private static final String[] KEYS = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};

    public List<String> keypadWords(String digits) {
        List<String> out = new ArrayList<>();
        if (digits.isEmpty()) return out;
        go(digits, 0, new StringBuilder(), out);
        return out;
    }

    private void go(String d, int i, StringBuilder sb, List<String> out) {
        if (i == d.length()) { out.add(sb.toString()); return; }
        for (char ch : KEYS[d.charAt(i) - '0'].toCharArray()) {
            sb.append(ch);
            go(d, i + 1, sb, out);
            sb.deleteCharAt(sb.length() - 1);
        }
    }
`, "py": 'def keypad_words(digits):\n    if not digits:\n        return []\n    keys = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl", "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}\n    out = []\n\n    def go(i, text):\n        if i == len(digits):\n            out.append(text)\n            return\n        for ch in keys[digits[i]]:\n            go(i + 1, text + ch)\n\n    go(0, "")\n    return out\n', "tests": ['["47"] -> ["gp", "gq", "gr", "gs", "hp", "hq", "hr", "hs", "ip", "iq", "ir", "is"]', '[""] -> []', '["9"] -> ["w", "x", "y", "z"]', '["79"] -> ["pw", "px", "py", "pz", "qw", "qx", "qy", "qz", "rw", "rx", "ry", "rz", "sw", "sx", "sy", "sz"]', '["234"] -> ["adg", "adh", "adi", "aeg", "aeh", "aei", "afg", "afh", "afi", "bdg", "bdh", "bdi", "beg", "beh", "bei", "bfg", "bfh", "bfi", "cdg", "cdh", "cdi", "ceg", "ceh", "cei", "cfg", "cfh", "cfi"]'], "hints": ["Each digit adds one letter, chosen from 3 or 4 options.", "Recurse over the digits, appending each possible letter.", "When the text is as long as the digits, record it."], "steps": ["If digits is empty return [].", "go(i, text): if i == len(digits) record text; else for each letter of key digits[i]: go(i + 1, text + letter).", 'go(0, "").'], "start_java": "class Solution {\n    public List<String> keypadWords(String digits) {\n        // Write your code here\n        return null;\n    }\n}\n", "idea": "Backtracking (or repeated cross product) handles any number of digits.", "mistakes": ['Returning [""] for empty input', "Mixing up 7 and 9, which have four letters"], "start_py": "def keypad_words(digits: str) -> list[str]:\n    # Write your code here\n    pass\n", "natural": "Nested loops, one per digit: only works when you know the number of digits in advance.", "spec": { "kind": "fn", "cmp": "sorted", "sig": "List<String> keypadWords(String digits)" }, "rules": ["0 ≤ len(digits) ≤ 4", "Digits are 2–9"], "why": "4 then 7: each of g, h, i followed by each of p, q, r, s." } });
