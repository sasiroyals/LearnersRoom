import {
  I150
} from "./c.XDRXMGVM.js";

// src/js/gen/i150.I150.heavy.11.js
import { lrHeavy } from "lr-shell";
lrHeavy(I150, { "11": { "help": { "brute_time": "O(n)", "limit": "Done by hand, walking backwards letter by letter, it is still linear, but every space case (leading, trailing, repeated) needs its own code. That is where bugs hide.", "brute": 'def reverse_words(s):\n    words, word = [], ""\n    for i in range(len(s) - 1, -1, -1):\n        if s[i] == " ":\n            if word:\n                words.append(word)\n                word = ""\n        else:\n            word = s[i] + word\n    if word:\n        words.append(word)\n    return " ".join(words)\n', "time_why": ["split reads the n characters once.", "reversed walks the list of words once, and join writes each character once.", "O(n) + O(n) + O(n) = O(n)."], "space_why": ["The list of words holds every letter once: O(n).", "The answer is another n characters."] }, "java": `    public String reverseWords(String s) {
        String[] words = s.trim().split("\\\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = words.length - 1; i >= 0; i--) {
            sb.append(words[i]);
            if (i > 0) sb.append(' ');
        }
        return sb.toString();
    }
`, "py": 'def reverse_words(s):\n    return " ".join(reversed(s.split()))\n', "tests": ['["sunrise over the hills"] -> "hills the over sunrise"', '["   quiet   morning "] -> "morning quiet"', '["fast  cars   go"] -> "go cars fast"', '["single"] -> "single"', '["  x  "] -> "x"', '["one two"] -> "two one"'], "hints": ["First find the words; extra spaces are not words.", "split() with no argument drops every run of spaces.", "Reverse the list of words and join them with one space."], "steps": ["words = s.split().", "Reverse words.", "Return ' '.join(words)."], "start_java": "class Solution {\n    public String reverseWords(String s) {\n        // Write your code here\n        return null;\n    }\n}\n", "idea": "Splitting on runs of whitespace gives exactly the words. Reverse that list and join with single spaces.", "mistakes": ["split(' ') keeps empty strings between double spaces", "Reversing the characters instead of the words"], "start_py": "def reverse_words(s: str) -> str:\n    # Write your code here\n    pass\n", "natural": "Walk the sentence backwards collecting characters, then fix up the spaces by hand. It works but is easy to get wrong.", "spec": { "kind": "fn", "cmp": "exact", "sig": "String reverseWords(String s)" }, "rules": ["1 ≤ len(s) ≤ 10⁴", "At least one word"], "why": 'The words are "sunrise", "over", "the", "hills"; reversed and joined with single spaces.' } });
