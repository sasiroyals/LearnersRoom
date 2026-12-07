# Important 150: originality and verification record

First checked 2026-12-05. The set of problems changed on 2026-12-07 and every problem was checked again. The
machine-readable record, one entry per problem, is [record.json](record.json).

## 2026-12-07: the same 150 questions as the common interview list

Learners asked to practise the questions that interview prep lists use, so the Important 150 now asks the same 150
questions as LeetCode's most-asked interview study list, one for one. Each problem page links to its LeetCode
counterpart ("also on LeetCode"). The list's name and its order are not used: the topics, the order inside them, the
titles and every piece of content are our own.

- 49 problems that were not on that list were retired (listed in record.json). Saved study plans and an unfinished
  interview test move to the problem that replaced them (`I150_RETIRED` in `src/js/29-i150.js`); progress on a retired
  problem stays stored but is not shown, because the new problem is a different question.
- 49 problems were written new: statement, examples, tests, rules, hints, explanation, Python and Java reference
  solutions, the brute-force walkthrough and its notes. Each was written without copying the public statement, then
  compared with it (below), and phrases or inputs that matched were rewritten.
- The judge learned the node kinds some of these questions need (lists with a loop, lists with random links, trees with
  next links, graphs and quad trees), and "Watch it run" draws each of them from the real trace.

## What was compared

Every problem was compared with the public statement of its LeetCode counterpart. leetcode.com refused automated requests
from the review machine, so the text came from the public mirror at github.com/doocs/leetcode (`README_EN.md` for each
problem). No paywall or login was involved; premium-only LeetCode content was not opened. Byte Sized Algorithms
(byte-sized-algorithms.vercel.app) could not be reached from the review machine, so it was **not** compared; it needs a
person to look at it.

For each problem the check looked at:

- **Tests**: does any test input equal an example input on the public page (same values, same order, per argument)?
- **Wording**: does any run of 6 words in our title, story, rules, example explanation, hints, idea, steps, mistakes or
  "Help me understand" notes also appear in the public statement?
- **Title**: is our title the same as theirs?

Solutions are standard algorithms (two pointers, BFS, dynamic programming, and so on). Their names and the textbook
technique are kept on purpose: they are what a learner needs to recognise. Our Python and Java code, hints, explanations
and walkthroughs were written for Learners Room.

## Results (all 150, 2026-12-07)

| Check | Result |
|---|---|
| Tests equal to a LeetCode example input | 22 tests in 16 problems, all tiny edge cases such as `[]`, `[[]]` or `n = 1` |
| Problems whose first (shown) example is LeetCode's | 0 |
| Shared 6-word phrases | 17 in 9 problems, all generic (constraints, or phrases such as "return the length of the longest") |
| Titles equal to LeetCode's | 0 |
| Public tests | 895, every one passed by the Python and the Java reference |

On 2026-12-05 the first pass had replaced 350 public tests that equalled LeetCode examples (323 in 143 problems before);
that history is kept per problem in record.json under `history_2026_12_05`.

## Hidden tests

`tools/i150_hidden.py` makes fresh hidden tests for a future server-side judge: inputs that follow each problem's rules,
answered by the Python reference, confirmed by the Java reference and (for the small ones) by the brute force. Where more
than one answer is right, the expected answer lists all of them, worked out from the rules rather than from the solution.
The real set (1485 tests) is kept **outside this repository** because the repository and the site are public. The tool
refuses to write inside the repository and `build.py` never reads it.

## Per-problem summary

Columns: kept = test numbers (from 1) still equal to a LeetCode example, all edge cases; phrases = shared 6-word phrases.

| Problem | Level | LeetCode counterpart | Added | Kept | Phrases | Python reference | Hidden tests |
|---|---|---|---|---|---|---|---|
| One good trade | Easy | 121. Best Time to Buy and Sell Stock | earlier | none | 0 | 7/7 public tests | 10 |
| The majority vote | Easy | 169. Majority Element | earlier | none | 0 | 6/6 public tests | 10 |
| How long is the last word? | Easy | 58. Length of Last Word | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Where does the word first appear? | Easy | 28. Find the Index of the First Occurrence in a String | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Rotate the playlist | Medium | 189. Rotate Array | earlier | none | 0 | 7/7 public tests | 10 |
| Product of the others | Medium | 238. Product of Array Except Self | earlier | none | 0 | 6/6 public tests | 10 |
| A set that can pick at random | Medium | 380. Insert Delete GetRandom O(1) | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The best stretch | Medium | 53. Maximum Subarray | earlier | none | 0 | 7/7 public tests | 10 |
| The best stretch on a ring | Medium | 918. Maximum Sum Circular Subarray | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Merge into the bigger list | Easy | 88. Merge Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| The shared beginning | Easy | 14. Longest Common Prefix | earlier | none | 0 | 6/6 public tests | 10 |
| A palindrome once cleaned | Easy | 125. Valid Palindrome | earlier | none | 0 | 7/7 public tests | 10 |
| Words in reverse order | Medium | 151. Reverse Words in a String | earlier | none | 0 | 6/6 public tests | 10 |
| Read a Roman numeral | Easy | 13. Roman to Integer | earlier | none | 9 | 7/7 public tests | 10 |
| Write a Roman numeral | Medium | 12. Integer to Roman | earlier | none | 0 | 7/7 public tests | 10 |
| Zigzag rows | Medium | 6. Zigzag Conversion | earlier | 3 | 0 | 6/6 public tests | 10 |
| Spread words evenly across lines | Hard | 68. Text Justification | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Impact score | Medium | 274. H-Index | earlier | none | 0 | 7/7 public tests | 10 |
| Rain between the walls | Hard | 42. Trapping Rain Water | earlier | none | 0 | 7/7 public tests | 10 |
| Add one to the digits | Easy | 66. Plus One | earlier | none | 0 | 6/6 public tests | 10 |
| Add two binary numbers | Easy | 67. Add Binary | earlier | none | 1 | 6/6 public tests | 10 |
| Drop every copy of a value | Easy | 27. Remove Element | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| One of each from a sorted list | Easy | 26. Remove Duplicates from Sorted Array | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| At most two of each | Medium | 80. Remove Duplicates from Sorted Array II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| A pair in a sorted list | Medium | 167. Two Sum II - Input Array Is Sorted | earlier | none | 0 | 6/6 public tests | 10 |
| Hidden in order | Easy | 392. Is Subsequence | earlier | none | 0 | 6/6 public tests | 10 |
| Three that cancel out | Medium | 15. 3Sum | earlier | none | 0 | 6/6 public tests | 10 |
| The widest tank | Medium | 11. Container With Most Water | earlier | none | 0 | 6/6 public tests | 10 |
| Longest run without a repeat | Medium | 3. Longest Substring Without Repeating Characters | earlier | none | 0 | 7/7 public tests | 10 |
| Shortest stretch to reach the goal | Medium | 209. Minimum Size Subarray Sum | earlier | none | 0 | 6/6 public tests | 10 |
| The smallest covering stretch | Hard | 76. Minimum Window Substring | earlier | none | 0 | 7/7 public tests | 10 |
| All the words, back to back | Hard | 30. Substring with Concatenation of All Words | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Two prices for the gift card | Easy | 1. Two Sum | earlier | none | 0 | 6/6 public tests | 10 |
| A repeat close by | Easy | 219. Contains Duplicate II | earlier | none | 0 | 6/6 public tests | 10 |
| Does the digit-square chain reach 1? | Easy | 202. Happy Number | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Same letters, different order | Easy | 242. Valid Anagram | earlier | none | 0 | 6/6 public tests | 10 |
| Group words by their letters | Medium | 49. Group Anagrams | earlier | 2 | 0 | 5/5 public tests | 10 |
| Cut-out letters | Easy | 383. Ransom Note | earlier | none | 0 | 6/6 public tests | 10 |
| A letter-for-letter code | Easy | 205. Isomorphic Strings | earlier | none | 0 | 6/6 public tests | 10 |
| Words follow the pattern | Easy | 290. Word Pattern | earlier | none | 0 | 6/6 public tests | 10 |
| The longest streak of numbers | Medium | 128. Longest Consecutive Sequence | earlier | none | 1 | 7/7 public tests | 10 |
| Read in a spiral | Medium | 54. Spiral Matrix | earlier | none | 0 | 6/6 public tests | 10 |
| Turn the picture | Medium | 48. Rotate Image | earlier | none | 0 | 5/5 public tests | 10 |
| Zero out the lines | Medium | 73. Set Matrix Zeroes | earlier | none | 0 | 6/6 public tests | 10 |
| Check a number puzzle | Medium | 36. Valid Sudoku | earlier | none | 0 | 5/5 public tests | 10 |
| One step of the life game | Medium | 289. Game of Life | earlier | none | 0 | 5/5 public tests | 10 |
| Describe a grid with a quad tree | Medium | 427. Construct Quad Tree | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Join overlapping bookings | Medium | 56. Merge Intervals | earlier | none | 0 | 6/6 public tests | 10 |
| Add a booking to the calendar | Medium | 57. Insert Interval | earlier | none | 0 | 6/6 public tests | 10 |
| Fewest pins to pop every balloon | Medium | 452. Minimum Number of Arrows to Burst Balloons | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Summarise the runs | Easy | 228. Summary Ranges | earlier | none | 0 | 6/6 public tests | 10 |
| Do the brackets close? | Easy | 20. Valid Parentheses | earlier | none | 0 | 7/7 public tests | 10 |
| A stack that knows its minimum | Medium | 155. Min Stack | earlier | none | 0 | 5/5 public tests | 10 |
| A postfix calculator | Medium | 150. Evaluate Reverse Polish Notation | earlier | none | 0 | 6/6 public tests | 10 |
| Work out a sum with brackets | Hard | 224. Basic Calculator | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Tidy a folder path | Medium | 71. Simplify Path | earlier | none | 0 | 6/6 public tests | 10 |
| Does the chain loop back? | Easy | 141. Linked List Cycle | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Zip two sorted chains | Easy | 21. Merge Two Sorted Lists | earlier | none | 0 | 5/5 public tests | 10 |
| Drop the k-th from the end | Medium | 19. Remove Nth Node From End of List | earlier | none | 1 | 5/5 public tests | 10 |
| Keep only values that appear once | Medium | 82. Remove Duplicates from Sorted List II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Add two numbers stored backwards | Medium | 2. Add Two Numbers | earlier | 2 | 0 | 5/5 public tests | 10 |
| Copy a list with random links | Medium | 138. Copy List with Random Pointer | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Rotate the chain | Medium | 61. Rotate List | earlier | none | 0 | 6/6 public tests | 10 |
| Split around a value | Medium | 86. Partition List | earlier | none | 0 | 5/5 public tests | 10 |
| Flip a section of the chain | Medium | 92. Reverse Linked List II | earlier | none | 0 | 5/5 public tests | 10 |
| Flip the chain in groups of k | Hard | 25. Reverse Nodes in k-Group | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Sort the chain | Medium | 148. Sort List | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| A cache that forgets the oldest | Medium | 146. LRU Cache | earlier | none | 0 | 5/5 public tests | 10 |
| How tall is the tree? | Easy | 104. Maximum Depth of Binary Tree | earlier | none | 1 | 5/5 public tests | 10 |
| Twin trees | Easy | 100. Same Tree | earlier | none | 0 | 5/5 public tests | 10 |
| Mirror the tree | Easy | 226. Invert Binary Tree | earlier | 3 | 0 | 5/5 public tests | 10 |
| Is it its own mirror? | Easy | 101. Symmetric Tree | earlier | none | 0 | 5/5 public tests | 10 |
| A path to the total | Easy | 112. Path Sum | earlier | none | 0 | 5/5 public tests | 10 |
| Count the nodes of a complete tree | Easy | 222. Count Complete Tree Nodes | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Floor by floor | Medium | 102. Binary Tree Level Order Traversal | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| The average of each level | Easy | 637. Average of Levels in Binary Tree | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The view from the right | Medium | 199. Binary Tree Right Side View | earlier | 3 | 0 | 5/5 public tests | 10 |
| Snake through the levels | Medium | 103. Binary Tree Zigzag Level Order Traversal | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| Link each level from left to right | Medium | 117. Populating Next Right Pointers in Each Node II | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Flatten the tree into a chain | Medium | 114. Flatten Binary Tree to Linked List | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Really a search tree? | Medium | 98. Validate Binary Search Tree | earlier | none | 0 | 6/6 public tests | 10 |
| The smallest gap in a search tree | Easy | 530. Minimum Absolute Difference in BST | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The k-th smallest in a search tree | Medium | 230. Kth Smallest Element in a BST | earlier | none | 1 | 5/5 public tests | 10 |
| Step through a search tree in order | Medium | 173. Binary Search Tree Iterator | 2026-12-07 | none | 0 | 5/5 public tests | 10 |
| Rebuild the tree from two walks | Medium | 105. Construct Binary Tree from Preorder and Inorder Traversal | earlier | none | 0 | 5/5 public tests | 10 |
| Rebuild the tree from in-order and post-order | Medium | 106. Construct Binary Tree from Inorder and Postorder Traversal | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The lowest shared ancestor | Medium | 236. Lowest Common Ancestor of a Binary Tree | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| A sorted list into a balanced search tree | Easy | 108. Convert Sorted Array to Binary Search Tree | earlier | none | 1 | 6/6 public tests | 10 |
| The richest path | Hard | 124. Binary Tree Maximum Path Sum | earlier | none | 0 | 6/6 public tests | 10 |
| Numbers along the paths | Medium | 129. Sum Root to Leaf Numbers | earlier | none | 0 | 5/5 public tests | 10 |
| Count the islands | Medium | 200. Number of Islands | earlier | none | 0 | 6/6 public tests | 10 |
| Copy a connected graph | Medium | 133. Clone Graph | 2026-12-07 | 2, 3 | 0 | 7/7 public tests | 10 |
| Can every course be finished? | Medium | 207. Course Schedule | earlier | none | 0 | 6/6 public tests | 10 |
| Fewest dice rolls on a board of ladders and slides | Medium | 909. Snakes and Ladders | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Fewest single-letter gene edits | Medium | 433. Minimum Genetic Mutation | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| An order for the courses | Medium | 210. Course Schedule II | earlier | none | 0 | 6/6 public tests | 10 |
| One letter at a time | Hard | 127. Word Ladder | earlier | none | 0 | 5/5 public tests | 10 |
| Exchange rates | Medium | 399. Evaluate Division | earlier | none | 0 | 5/5 public tests | 10 |
| Capture the surrounded regions | Medium | 130. Surrounded Regions | earlier | none | 0 | 5/5 public tests | 10 |
| Build a prefix tree | Medium | 208. Implement Trie (Prefix Tree) | earlier | none | 0 | 5/5 public tests | 10 |
| Words with wildcards | Medium | 211. Design Add and Search Words Data Structure | earlier | none | 0 | 5/5 public tests | 10 |
| Find the words in the letter grid | Hard | 212. Word Search II | earlier | none | 0 | 5/5 public tests | 10 |
| Every way to choose k numbers | Medium | 77. Combinations | 2026-12-07 | none | 1 | 6/6 public tests | 10 |
| Every ordering | Medium | 46. Permutations | earlier | none | 0 | 5/5 public tests | 10 |
| Coin combinations for an amount | Medium | 39. Combination Sum | earlier | none | 0 | 5/5 public tests | 10 |
| Words from a phone keypad | Medium | 17. Letter Combinations of a Phone Number | earlier | none | 0 | 5/5 public tests | 10 |
| Every balanced bracket text | Medium | 22. Generate Parentheses | earlier | 3, 4 | 0 | 5/5 public tests | 3 |
| Peaceful queens | Hard | 52. N-Queens II | earlier | 3, 6 | 0 | 7/7 public tests | 2 |
| Trace a word in the grid | Medium | 79. Word Search | earlier | none | 0 | 5/5 public tests | 10 |
| Where it goes | Easy | 35. Search Insert Position | earlier | none | 0 | 6/6 public tests | 10 |
| Search a grid sorted row after row | Medium | 74. Search a 2D Matrix | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Find a peak | Medium | 162. Find Peak Element | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| First and last copy | Medium | 34. Find First and Last Position of Element in Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| Search a turned list | Medium | 33. Search in Rotated Sorted Array | earlier | none | 0 | 7/7 public tests | 10 |
| The smallest in a turned list | Medium | 153. Find Minimum in Rotated Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| The whole square root | Easy | 69. Sqrt(x) | earlier | none | 0 | 7/7 public tests | 10 |
| The middle of two sorted lists | Hard | 4. Median of Two Sorted Arrays | earlier | none | 0 | 7/7 public tests | 10 |
| The k-th biggest | Medium | 215. Kth Largest Element in an Array | earlier | none | 0 | 5/5 public tests | 10 |
| The k pairs with the smallest sums | Medium | 373. Find K Pairs with Smallest Sums | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Zip k sorted chains | Hard | 23. Merge k Sorted Lists | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| Grow your capital with k projects | Hard | 502. IPO | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The running median | Hard | 295. Find Median from Data Stream | earlier | none | 0 | 5/5 public tests | 10 |
| As many trades as you like | Medium | 122. Best Time to Buy and Sell Stock II | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Reach the last stone | Medium | 55. Jump Game | earlier | none | 0 | 6/6 public tests | 10 |
| Fewest hops to the end | Medium | 45. Jump Game II | earlier | none | 0 | 6/6 public tests | 10 |
| Round the fuel loop | Medium | 134. Gas Station | earlier | none | 0 | 5/5 public tests | 10 |
| Fair stickers | Hard | 135. Candy | earlier | none | 0 | 6/6 public tests | 10 |
| Ways up the stairs | Easy | 70. Climbing Stairs | earlier | 3 | 0 | 6/6 public tests | 10 |
| Collect without neighbours | Medium | 198. House Robber | earlier | none | 0 | 6/6 public tests | 10 |
| The cheapest way down the number pyramid | Medium | 120. Triangle | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Fewest coins | Medium | 322. Coin Change | earlier | none | 0 | 6/6 public tests | 10 |
| Longest climb | Medium | 300. Longest Increasing Subsequence | earlier | none | 0 | 6/6 public tests | 10 |
| The longest stretch that reads the same backwards | Medium | 5. Longest Palindromic Substring | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Fix the typo | Medium | 72. Edit Distance | earlier | none | 0 | 6/6 public tests | 10 |
| Is it two strings woven together? | Medium | 97. Interleaving String | 2026-12-07 | none | 0 | 8/8 public tests | 10 |
| Split into dictionary words | Medium | 139. Word Break | earlier | none | 0 | 6/6 public tests | 10 |
| At most two trades | Hard | 123. Best Time to Buy and Sell Stock III | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| At most k trades | Hard | 188. Best Time to Buy and Sell Stock IV | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Paths past the rocks | Medium | 63. Unique Paths II | earlier | none | 0 | 6/6 public tests | 10 |
| The cheapest path across the grid | Medium | 64. Minimum Path Sum | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The largest square of ones | Medium | 221. Maximal Square | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The loner | Easy | 136. Single Number | earlier | none | 0 | 5/5 public tests | 10 |
| How many 1 bits? | Easy | 191. Number of 1 Bits | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Mirror the 32 bits | Easy | 190. Reverse Bits | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| The one that is not in a three | Medium | 137. Single Number II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| AND every number in a range | Medium | 201. Bitwise AND of Numbers Range | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Does the number read the same backwards? | Easy | 9. Palindrome Number | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Zeros at the end of n! | Medium | 172. Factorial Trailing Zeroes | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Quick power | Medium | 50. Pow(x, n) | earlier | none | 1 | 6/6 public tests | 10 |
| The most points on one straight line | Hard | 149. Max Points on a Line | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
