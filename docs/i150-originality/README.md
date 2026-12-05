# Important 150: originality and verification record

Checked 2026-12-05. The machine-readable record, one entry per problem, is [record.json](record.json).

## What was compared

Every one of the 150 problems was compared with the public statement of the closest LeetCode problem. leetcode.com refused
automated requests from the review machine, so the text came from the public mirror at github.com/doocs/leetcode
(`README_EN.md` for each problem). No paywall or login was involved; premium-only LeetCode content was not opened.
Byte Sized Algorithms (byte-sized-algorithms.vercel.app) could not be reached from the review machine at all, so it was
**not** compared; it needs a person to look at it.

For each problem the check looked at:

- **Tests**: does any test input equal an example input on the public page (same values, same order, per argument)?
- **Wording**: does any run of 6 words in our title, story, rules, example explanation, hints, idea, steps, mistakes or
  "Help me understand" notes also appear in the public statement?
- **Title**: is our title the same as theirs?

Solutions are standard algorithms (two pointers, BFS, dynamic programming, and so on). Their names and the textbook
technique are kept on purpose: they are what a learner needs to recognise. Our Python and Java code, hints, explanations
and walkthroughs were written for Learners Room.

## Results

| | Before | After |
|---|---|---|
| Tests equal to a LeetCode example input | 323 tests in 143 problems | 24 tests in 18 problems, all tiny edge cases |
| Problems whose first (shown) example is LeetCode's | 136 | 0 |
| Shared 6-word phrases | 90 | 22, all generic ("return the length of the longest", "fits in a 32-bit integer") |
| Titles equal to LeetCode's | 0 | 0 |

- 350 public tests were replaced with new inputs, 144 example explanations rewritten to match, 15 statements reworded,
  5 notes and hints that quoted LeetCode examples rewritten, and two parameter-only problems (bracket pairs, queens)
  reordered so example 1 is no longer LeetCode's.
- The 24 tests still equal to a LeetCode example are inputs like `[]`, `[1]`, `[[0], [0]]` or `n = 1`: an edge case has
  only one way to be written.
- Every answer was produced by the Python reference and confirmed by the Java reference and the brute-force walkthrough
  solution (`python tools/i150.py check`, `python tools/i150.py help`).

**Selection and order.** All 150 problems are classic interview problems, so each has a LeetCode counterpart; 101 of
them are also in LeetCode's "Top Interview 150" list. Our grouping (17 topics, our own order and counts) and our titles
differ from that list. Whether the overlap of the selection, and the name "Important 150", need changing is a product and
legal question left for a person to decide.

## Hidden tests

`tools/i150_hidden.py` makes fresh hidden tests for a future server-side judge: inputs that follow each problem's rules,
answered by the Python reference, confirmed by the Java reference and (for the small ones) by the brute force. The real
set is kept **outside this repository** because the repository and the site are public. The tool refuses to write inside
the repository and `build.py` never reads it.

## Per-problem summary

Columns: LeetCode tests before = tests equal to a LeetCode example before this change; kept = test numbers (from 1) still
equal to one, all edge cases; phrases = shared 6-word phrases left.

| Problem | Level | Closest LeetCode problem | LeetCode tests before | Replaced | Kept | Phrases | Python reference | Hidden tests |
|---|---|---|---|---|---|---|---|---|
| Running totals | Easy | 1480. Running Sum of 1d Array | 1 | 1 | none | 0 | 6/6 public tests | 10 |
| One good trade | Easy | 121. Best Time to Buy and Sell Stock | 2 | 2 | none | 0 | 7/7 public tests | 10 |
| Zeros to the back | Easy | 283. Move Zeroes | 2 | 1 | 2 | 0 | 6/6 public tests | 10 |
| The majority vote | Easy | 169. Majority Element | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Rotate the playlist | Medium | 189. Rotate Array | 2 | 2 | none | 0 | 7/7 public tests | 10 |
| Product of the others | Medium | 238. Product of Array Except Self | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| The best stretch | Medium | 53. Maximum Subarray | 1 | 1 | none | 0 | 7/7 public tests | 10 |
| Merge into the bigger list | Easy | 88. Merge Sorted Array | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| The shared beginning | Easy | 14. Longest Common Prefix | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| A palindrome once cleaned | Easy | 125. Valid Palindrome | 3 | 4 | none | 0 | 7/7 public tests | 10 |
| Words in reverse order | Medium | 151. Reverse Words in a String | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Squeeze the runs | Easy | 443. String Compression | 1 | 0 | 6 | 0 | 6/6 public tests | 10 |
| Read a Roman numeral | Easy | 13. Roman to Integer | 3 | 3 | none | 9 | 7/7 public tests | 10 |
| Write a Roman numeral | Medium | 12. Integer to Roman | 2 | 4 | none | 0 | 7/7 public tests | 10 |
| Zigzag rows | Medium | 6. Zigzag Conversion | 3 | 2 | 3 | 0 | 6/6 public tests | 10 |
| Impact score | Medium | 274. H-Index | 2 | 2 | none | 0 | 7/7 public tests | 10 |
| The smallest missing ticket | Hard | 41. First Missing Positive | 3 | 3 | none | 0 | 7/7 public tests | 10 |
| Rain between the walls | Hard | 42. Trapping Rain Water | 2 | 2 | none | 0 | 7/7 public tests | 10 |
| Add one to the digits | Easy | 66. Plus One | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Add two binary numbers | Easy | 67. Add Binary | 2 | 2 | none | 1 | 6/6 public tests | 10 |
| A row of the number triangle | Easy | 119. Pascal's Triangle II | 3 | 1 | 2, 3 | 1 | 5/5 public tests | 10 |
| The next arrangement | Medium | 31. Next Permutation | 3 | 3 | none | 0 | 7/7 public tests | 10 |
| A pair in a sorted list | Medium | 167. Two Sum II - Input Array Is Sorted | 1 | 1 | none | 0 | 6/6 public tests | 10 |
| Hidden in order | Easy | 392. Is Subsequence | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Three that cancel out | Medium | 15. 3Sum | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| The widest tank | Medium | 11. Container With Most Water | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Sort three colours | Medium | 75. Sort Colors | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Squares, still sorted | Easy | 977. Squares of a Sorted Array | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Swap the vowels | Easy | 345. Reverse Vowels of a String | 0 | 1 | none | 0 | 6/6 public tests | 10 |
| Closest three to the target | Medium | 16. 3Sum Closest | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| The best k days in a row | Easy | 643. Maximum Average Subarray I | 1 | 1 | 3 | 0 | 6/6 public tests | 10 |
| Longest run without a repeat | Medium | 3. Longest Substring Without Repeating Characters | 3 | 5 | none | 0 | 7/7 public tests | 10 |
| Shortest stretch to reach the goal | Medium | 209. Minimum Size Subarray Sum | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Longest run after k repaints | Medium | 424. Longest Repeating Character Replacement | 2 | 2 | none | 1 | 6/6 public tests | 10 |
| A scramble hidden inside | Medium | 567. Permutation in String | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Longest run of ones after k flips | Medium | 1004. Max Consecutive Ones III | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| The smallest covering stretch | Hard | 76. Minimum Window Substring | 3 | 5 | none | 0 | 7/7 public tests | 10 |
| Two prices for the gift card | Easy | 1. Two Sum | 3 | 5 | none | 0 | 6/6 public tests | 10 |
| A repeat close by | Easy | 219. Contains Duplicate II | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Same letters, different order | Easy | 242. Valid Anagram | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Group words by their letters | Medium | 49. Group Anagrams | 3 | 2 | 2 | 0 | 5/5 public tests | 10 |
| Cut-out letters | Easy | 383. Ransom Note | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| A letter-for-letter code | Easy | 205. Isomorphic Strings | 2 | 4 | none | 0 | 6/6 public tests | 10 |
| Words follow the pattern | Easy | 290. Word Pattern | 2 | 4 | none | 0 | 6/6 public tests | 10 |
| The longest streak of numbers | Medium | 128. Longest Consecutive Sequence | 2 | 2 | none | 1 | 7/7 public tests | 10 |
| Stretches that add up to k | Medium | 560. Subarray Sum Equals K | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Read in a spiral | Medium | 54. Spiral Matrix | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Turn the picture | Medium | 48. Rotate Image | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Zero out the lines | Medium | 73. Set Matrix Zeroes | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Check a number puzzle | Medium | 36. Valid Sudoku | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| One step of the life game | Medium | 289. Game of Life | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Join overlapping bookings | Medium | 56. Merge Intervals | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Add a booking to the calendar | Medium | 57. Insert Interval | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Fewest cancellations | Medium | 435. Non-overlapping Intervals | 3 | 4 | none | 0 | 5/5 public tests | 10 |
| How many rooms? | Medium | 253. Meeting Rooms II | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Summarise the runs | Easy | 228. Summary Ranges | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Do the brackets close? | Easy | 20. Valid Parentheses | 4 | 4 | none | 0 | 7/7 public tests | 10 |
| A stack that knows its minimum | Medium | 155. Min Stack | 0 | 1 | none | 0 | 5/5 public tests | 10 |
| A postfix calculator | Medium | 150. Evaluate Reverse Polish Notation | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Days until a warmer day | Medium | 739. Daily Temperatures | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Tidy a folder path | Medium | 71. Simplify Path | 1 | 4 | none | 0 | 6/6 public tests | 10 |
| A queue made of two stacks | Easy | 232. Implement Queue using Stacks | 0 | 1 | none | 0 | 5/5 public tests | 10 |
| The biggest poster on the skyline | Hard | 84. Largest Rectangle in Histogram | 2 | 3 | none | 0 | 7/7 public tests | 10 |
| Expand the repeats | Medium | 394. Decode String | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Flip the chain | Easy | 206. Reverse Linked List | 3 | 2 | 3 | 0 | 5/5 public tests | 10 |
| Zip two sorted chains | Easy | 21. Merge Two Sorted Lists | 1 | 2 | none | 0 | 5/5 public tests | 10 |
| The middle link | Easy | 876. Middle of the Linked List | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Drop the k-th from the end | Medium | 19. Remove Nth Node From End of List | 3 | 3 | none | 1 | 5/5 public tests | 10 |
| Remove repeats from a sorted chain | Easy | 83. Remove Duplicates from Sorted List | 1 | 2 | none | 0 | 5/5 public tests | 10 |
| Add two numbers stored backwards | Medium | 2. Add Two Numbers | 2 | 2 | 2 | 0 | 5/5 public tests | 10 |
| Weave the ends together | Medium | 143. Reorder List | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Rotate the chain | Medium | 61. Rotate List | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Split around a value | Medium | 86. Partition List | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Flip a section of the chain | Medium | 92. Reverse Linked List II | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| A cache that forgets the oldest | Medium | 146. LRU Cache | 0 | 1 | none | 0 | 5/5 public tests | 10 |
| How tall is the tree? | Easy | 104. Maximum Depth of Binary Tree | 2 | 2 | none | 1 | 5/5 public tests | 10 |
| Twin trees | Easy | 100. Same Tree | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Mirror the tree | Easy | 226. Invert Binary Tree | 3 | 2 | 3 | 0 | 5/5 public tests | 10 |
| Is it its own mirror? | Easy | 101. Symmetric Tree | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| A path to the total | Easy | 112. Path Sum | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Floor by floor | Medium | 102. Binary Tree Level Order Traversal | 3 | 1 | 2, 3 | 0 | 5/5 public tests | 10 |
| The view from the right | Medium | 199. Binary Tree Right Side View | 3 | 2 | 3 | 0 | 5/5 public tests | 10 |
| Snake through the levels | Medium | 103. Binary Tree Zigzag Level Order Traversal | 3 | 1 | 2, 3 | 0 | 5/5 public tests | 10 |
| The widest path | Easy | 543. Diameter of Binary Tree | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Evenly balanced? | Easy | 110. Balanced Binary Tree | 3 | 2 | 3 | 0 | 5/5 public tests | 10 |
| Really a search tree? | Medium | 98. Validate Binary Search Tree | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| The k-th smallest in a search tree | Medium | 230. Kth Smallest Element in a BST | 2 | 3 | none | 1 | 5/5 public tests | 10 |
| The closest shared ancestor in a search tree | Medium | 235. Lowest Common Ancestor of a Binary Search Tree | 3 | 5 | none | 0 | 5/5 public tests | 10 |
| Rebuild the tree from two walks | Medium | 105. Construct Binary Tree from Preorder and Inorder Traversal | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| A sorted list into a balanced search tree | Easy | 108. Convert Sorted Array to Binary Search Tree | 2 | 2 | none | 1 | 6/6 public tests | 10 |
| The richest path | Hard | 124. Binary Tree Maximum Path Sum | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Unbeaten nodes | Medium | 1448. Count Good Nodes in Binary Tree | 3 | 2 | 3 | 0 | 5/5 public tests | 10 |
| Numbers along the paths | Medium | 129. Sum Root to Leaf Numbers | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Count the islands | Medium | 200. Number of Islands | 1 | 1 | none | 0 | 6/6 public tests | 10 |
| The paint bucket | Easy | 733. Flood Fill | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Spreading mould | Medium | 994. Rotting Oranges | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Can every course be finished? | Medium | 207. Course Schedule | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| An order for the courses | Medium | 210. Course Schedule II | 1 | 2 | none | 0 | 6/6 public tests | 10 |
| The shortest clear path | Medium | 1091. Shortest Path in Binary Matrix | 3 | 3 | none | 1 | 6/6 public tests | 10 |
| One letter at a time | Hard | 127. Word Ladder | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| How long for the signal to reach everyone? | Medium | 743. Network Delay Time | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| How many friend groups? | Medium | 323. Number of Connected Components in an Undirected Graph | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| The extra cable | Medium | 684. Redundant Connection | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Cheapest trip with few stops | Medium | 787. Cheapest Flights Within K Stops | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Exchange rates | Medium | 399. Evaluate Division | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Capture the surrounded regions | Medium | 130. Surrounded Regions | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Build a prefix tree | Medium | 208. Implement Trie (Prefix Tree) | 0 | 1 | none | 0 | 5/5 public tests | 10 |
| Words with wildcards | Medium | 211. Design Add and Search Words Data Structure | 0 | 1 | none | 0 | 5/5 public tests | 10 |
| Find the words in the letter grid | Hard | 212. Word Search II | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Every possible selection | Medium | 78. Subsets | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Every ordering | Medium | 46. Permutations | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Coin combinations for an amount | Medium | 39. Combination Sum | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Words from a phone keypad | Medium | 17. Letter Combinations of a Phone Number | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Every balanced bracket text | Medium | 22. Generate Parentheses | 2 | 0 | 3, 4 | 0 | 5/5 public tests | 3 |
| Peaceful queens | Hard | 52. N-Queens II | 2 | 0 | 3, 6 | 0 | 7/7 public tests | 2 |
| Trace a word in the grid | Medium | 79. Word Search | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Cut into mirror pieces | Medium | 131. Palindrome Partitioning | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Where it goes | Easy | 35. Search Insert Position | 3 | 4 | none | 0 | 6/6 public tests | 10 |
| First and last copy | Medium | 34. Find First and Last Position of Element in Sorted Array | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Search a turned list | Medium | 33. Search in Rotated Sorted Array | 3 | 3 | none | 0 | 7/7 public tests | 10 |
| The smallest in a turned list | Medium | 153. Find Minimum in Rotated Sorted Array | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| The whole square root | Easy | 69. Sqrt(x) | 2 | 3 | none | 0 | 7/7 public tests | 10 |
| The top of the mountain | Medium | 852. Peak Index in a Mountain Array | 1 | 3 | none | 0 | 5/5 public tests | 10 |
| The slowest reading speed | Medium | 875. Koko Eating Bananas | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| The middle of two sorted lists | Hard | 4. Median of Two Sorted Arrays | 2 | 2 | none | 0 | 7/7 public tests | 10 |
| The k-th biggest | Medium | 215. Kth Largest Element in an Array | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| The k most frequent | Medium | 347. Top K Frequent Elements | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Smash the stones | Easy | 1046. Last Stone Weight | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Zip k sorted chains | Hard | 23. Merge k Sorted Lists | 3 | 1 | 2, 3 | 0 | 5/5 public tests | 10 |
| The running median | Hard | 295. Find Median from Data Stream | 0 | 2 | none | 0 | 5/5 public tests | 10 |
| Reach the last stone | Medium | 55. Jump Game | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Fewest hops to the end | Medium | 45. Jump Game II | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Round the fuel loop | Medium | 134. Gas Station | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| Fair stickers | Hard | 135. Candy | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Cut into letter blocks | Medium | 763. Partition Labels | 1 | 1 | none | 0 | 6/6 public tests | 10 |
| Ways up the stairs | Easy | 70. Climbing Stairs | 2 | 1 | 3 | 0 | 6/6 public tests | 10 |
| Collect without neighbours | Medium | 198. House Robber | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Fewest coins | Medium | 322. Coin Change | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Count the coin mixes | Medium | 518. Coin Change II | 3 | 3 | none | 0 | 6/6 public tests | 10 |
| Longest climb | Medium | 300. Longest Increasing Subsequence | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| The shared thread | Medium | 1143. Longest Common Subsequence | 3 | 4 | none | 0 | 6/6 public tests | 10 |
| Fix the typo | Medium | 72. Edit Distance | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Split into dictionary words | Medium | 139. Word Break | 2 | 3 | none | 0 | 6/6 public tests | 10 |
| Paths past the rocks | Medium | 63. Unique Paths II | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| Read the number message | Medium | 91. Decode Ways | 3 | 4 | none | 3 | 6/6 public tests | 10 |
| Split into two equal halves | Medium | 416. Partition Equal Subset Sum | 2 | 2 | none | 0 | 6/6 public tests | 10 |
| The loner | Easy | 136. Single Number | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Count the ones | Easy | 338. Counting Bits | 2 | 2 | none | 0 | 5/5 public tests | 10 |
| The missing ticket | Easy | 268. Missing Number | 3 | 3 | none | 0 | 5/5 public tests | 10 |
| Quick power | Medium | 50. Pow(x, n) | 3 | 3 | none | 1 | 6/6 public tests | 10 |
