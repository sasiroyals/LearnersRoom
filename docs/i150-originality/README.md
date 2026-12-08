# Important 150: originality and verification record

First checked 2026-12-05. The set of problems changed twice on 2026-12-07 and every problem was checked again. The
machine-readable record, one entry per problem, is [record.json](record.json).

## 2026-12-07, second change: our own selection, familiar names, grouped by idea

The same day, the person asked for three more changes, which this record reflects:

- **Our own selection.** So that the collection is not a copy of any one published list, 15 problems were swapped for
  other well-known interview problems (listed in record.json under `retired_2026_12_07_second_change` and
  `restored_2026_12_07_second_change`). The restored problems are ones Learners Room had written itself before; they
  were checked again below. Saved plans and an unfinished test move to the replacement, as before.
- **Familiar names.** Problems now use the names interview candidates know (for example "Two Sum"), so learners do
  not have to learn a second name. Our earlier title is kept in the data as `former` and still finds the problem in
  search. Every title therefore equals its LeetCode title; this is deliberate and is listed for legal review.
- **Grouped by idea.** The problems are grouped by their main algorithmic idea, Easy to Medium to Hard inside each
  group, with secondary ideas as tags and the DSA lessons to watch first. The grouping and order are our own.

Each problem page still links its LeetCode counterpart, with a note that Learners Room is independent and not
affiliated with LeetCode.

## What was compared

Every problem was compared with the public statement of its LeetCode counterpart. leetcode.com refused automated requests
from the review machine, so the text came from the public mirror at github.com/doocs/leetcode (`README_EN.md` for each
problem). No paywall or login was involved; premium-only LeetCode content was not opened. Byte Sized Algorithms
(byte-sized-algorithms.vercel.app) could not be reached from the review machine, so it was **not** compared; it needs a
person to look at it.

For each problem the check looked at:

- **Tests**: does any test input equal an example input on the public page (same values, same order, per argument)?
- **Wording**: does any run of 6 words in our title, story, rules, example explanation, hints, idea, steps, mistakes or
  brute-force notes also appear in the public statement?
- **Title**: is our title the same as theirs? (Since the second change it always is, on purpose.)

Solutions are standard algorithms (two pointers, BFS, dynamic programming, and so on). Their names and the textbook
technique are kept on purpose: they are what a learner needs to recognise. Our Python and Java code, hints, explanations
and walkthroughs were written for Learners Room.

## Results (all 150, 2026-12-07)

| Check | Result |
|---|---|
| Tests equal to a LeetCode example input | 24 tests in 18 problems, all tiny edge cases such as `[]`, `[[]]` or `n = 1` |
| Problems whose first (shown) example is LeetCode's | 0 |
| Shared 6-word phrases | 18 in 10 problems, all generic (constraints, or phrases such as "return the length of the longest") |
| Titles equal to LeetCode's | 150 |
| Public tests | 886, every one passed by the Python and the Java reference |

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
| Best Time to Buy and Sell Stock | Easy | 121. Best Time to Buy and Sell Stock | earlier | none | 0 | 7/7 public tests | 10 |
| Majority Element | Easy | 169. Majority Element | earlier | none | 0 | 6/6 public tests | 10 |
| Plus One | Easy | 66. Plus One | earlier | none | 0 | 6/6 public tests | 10 |
| Rotate Array | Medium | 189. Rotate Array | earlier | none | 0 | 7/7 public tests | 10 |
| Maximum Subarray | Medium | 53. Maximum Subarray | earlier | none | 0 | 7/7 public tests | 10 |
| Maximum Sum Circular Subarray | Medium | 918. Maximum Sum Circular Subarray | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Length of Last Word | Easy | 58. Length of Last Word | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Find the Index of the First Occurrence in a String | Easy | 28. Find the Index of the First Occurrence in a String | 2026-12-07 | none | 1 | 7/7 public tests | 10 |
| Longest Common Prefix | Easy | 14. Longest Common Prefix | earlier | none | 0 | 6/6 public tests | 10 |
| Roman to Integer | Easy | 13. Roman to Integer | earlier | none | 9 | 7/7 public tests | 10 |
| Add Binary | Easy | 67. Add Binary | earlier | none | 1 | 6/6 public tests | 10 |
| Reverse Words in a String | Medium | 151. Reverse Words in a String | earlier | none | 0 | 6/6 public tests | 10 |
| Integer to Roman | Medium | 12. Integer to Roman | earlier | none | 0 | 7/7 public tests | 10 |
| Two Sum | Easy | 1. Two Sum | earlier | none | 0 | 6/6 public tests | 10 |
| Contains Duplicate II | Easy | 219. Contains Duplicate II | earlier | none | 0 | 6/6 public tests | 10 |
| Happy Number | Easy | 202. Happy Number | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Valid Anagram | Easy | 242. Valid Anagram | earlier | none | 0 | 6/6 public tests | 10 |
| Ransom Note | Easy | 383. Ransom Note | earlier | none | 0 | 6/6 public tests | 10 |
| Isomorphic Strings | Easy | 205. Isomorphic Strings | earlier | none | 0 | 6/6 public tests | 10 |
| Word Pattern | Easy | 290. Word Pattern | earlier | none | 0 | 6/6 public tests | 10 |
| Group Anagrams | Medium | 49. Group Anagrams | earlier | 2 | 0 | 5/5 public tests | 10 |
| Longest Consecutive Sequence | Medium | 128. Longest Consecutive Sequence | earlier | none | 1 | 7/7 public tests | 10 |
| Move Zeroes | Easy | 283. Move Zeroes | restored | 2 | 0 | 6/6 public tests | 10 |
| Merge Sorted Array | Easy | 88. Merge Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| Valid Palindrome | Easy | 125. Valid Palindrome | earlier | none | 0 | 7/7 public tests | 10 |
| Remove Element | Easy | 27. Remove Element | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Remove Duplicates from Sorted Array | Easy | 26. Remove Duplicates from Sorted Array | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Is Subsequence | Easy | 392. Is Subsequence | earlier | none | 0 | 6/6 public tests | 10 |
| Remove Duplicates from Sorted Array II | Medium | 80. Remove Duplicates from Sorted Array II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Two Sum II - Input Array Is Sorted | Medium | 167. Two Sum II - Input Array Is Sorted | earlier | none | 0 | 6/6 public tests | 10 |
| 3Sum | Medium | 15. 3Sum | earlier | none | 0 | 6/6 public tests | 10 |
| Container With Most Water | Medium | 11. Container With Most Water | earlier | none | 0 | 6/6 public tests | 10 |
| Sort Colors | Medium | 75. Sort Colors | restored | none | 0 | 6/6 public tests | 10 |
| Trapping Rain Water | Hard | 42. Trapping Rain Water | earlier | none | 0 | 7/7 public tests | 10 |
| Longest Substring Without Repeating Characters | Medium | 3. Longest Substring Without Repeating Characters | earlier | none | 0 | 7/7 public tests | 10 |
| Minimum Size Subarray Sum | Medium | 209. Minimum Size Subarray Sum | earlier | none | 0 | 6/6 public tests | 10 |
| Max Consecutive Ones III | Medium | 1004. Max Consecutive Ones III | restored | none | 0 | 6/6 public tests | 10 |
| Minimum Window Substring | Hard | 76. Minimum Window Substring | earlier | none | 0 | 7/7 public tests | 10 |
| Product of Array Except Self | Medium | 238. Product of Array Except Self | earlier | none | 0 | 6/6 public tests | 10 |
| Spiral Matrix | Medium | 54. Spiral Matrix | earlier | none | 0 | 6/6 public tests | 10 |
| Rotate Image | Medium | 48. Rotate Image | earlier | none | 0 | 5/5 public tests | 10 |
| Set Matrix Zeroes | Medium | 73. Set Matrix Zeroes | earlier | none | 0 | 6/6 public tests | 10 |
| Valid Sudoku | Medium | 36. Valid Sudoku | earlier | none | 0 | 5/5 public tests | 10 |
| Game of Life | Medium | 289. Game of Life | earlier | none | 0 | 5/5 public tests | 10 |
| Summary Ranges | Easy | 228. Summary Ranges | earlier | none | 0 | 6/6 public tests | 10 |
| Merge Intervals | Medium | 56. Merge Intervals | earlier | none | 0 | 6/6 public tests | 10 |
| Insert Interval | Medium | 57. Insert Interval | earlier | none | 0 | 6/6 public tests | 10 |
| Minimum Number of Arrows to Burst Balloons | Medium | 452. Minimum Number of Arrows to Burst Balloons | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Valid Parentheses | Easy | 20. Valid Parentheses | earlier | none | 0 | 7/7 public tests | 10 |
| Daily Temperatures | Medium | 739. Daily Temperatures | restored | none | 0 | 6/6 public tests | 10 |
| Min Stack | Medium | 155. Min Stack | earlier | none | 0 | 5/5 public tests | 10 |
| Evaluate Reverse Polish Notation | Medium | 150. Evaluate Reverse Polish Notation | earlier | none | 0 | 6/6 public tests | 10 |
| Simplify Path | Medium | 71. Simplify Path | earlier | none | 0 | 6/6 public tests | 10 |
| Basic Calculator | Hard | 224. Basic Calculator | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Reverse Linked List | Easy | 206. Reverse Linked List | restored | 3 | 0 | 5/5 public tests | 10 |
| Linked List Cycle | Easy | 141. Linked List Cycle | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Merge Two Sorted Lists | Easy | 21. Merge Two Sorted Lists | earlier | none | 0 | 5/5 public tests | 10 |
| Remove Nth Node From End of List | Medium | 19. Remove Nth Node From End of List | earlier | none | 1 | 5/5 public tests | 10 |
| Remove Duplicates from Sorted List II | Medium | 82. Remove Duplicates from Sorted List II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Add Two Numbers | Medium | 2. Add Two Numbers | earlier | 2 | 0 | 5/5 public tests | 10 |
| Copy List with Random Pointer | Medium | 138. Copy List with Random Pointer | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Rotate List | Medium | 61. Rotate List | earlier | none | 0 | 6/6 public tests | 10 |
| Partition List | Medium | 86. Partition List | earlier | none | 0 | 5/5 public tests | 10 |
| Reverse Linked List II | Medium | 92. Reverse Linked List II | earlier | none | 0 | 5/5 public tests | 10 |
| LRU Cache | Medium | 146. LRU Cache | earlier | none | 0 | 5/5 public tests | 10 |
| Sort List | Medium | 148. Sort List | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Reverse Nodes in k-Group | Hard | 25. Reverse Nodes in k-Group | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Search Insert Position | Easy | 35. Search Insert Position | earlier | none | 0 | 6/6 public tests | 10 |
| Sqrt(x) | Easy | 69. Sqrt(x) | earlier | none | 0 | 7/7 public tests | 10 |
| Search a 2D Matrix | Medium | 74. Search a 2D Matrix | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Find Peak Element | Medium | 162. Find Peak Element | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Find First and Last Position of Element in Sorted Array | Medium | 34. Find First and Last Position of Element in Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| Search in Rotated Sorted Array | Medium | 33. Search in Rotated Sorted Array | earlier | none | 0 | 7/7 public tests | 10 |
| Find Minimum in Rotated Sorted Array | Medium | 153. Find Minimum in Rotated Sorted Array | earlier | none | 0 | 6/6 public tests | 10 |
| Median of Two Sorted Arrays | Hard | 4. Median of Two Sorted Arrays | earlier | none | 0 | 7/7 public tests | 10 |
| Maximum Depth of Binary Tree | Easy | 104. Maximum Depth of Binary Tree | earlier | none | 1 | 5/5 public tests | 10 |
| Same Tree | Easy | 100. Same Tree | earlier | none | 0 | 5/5 public tests | 10 |
| Invert Binary Tree | Easy | 226. Invert Binary Tree | earlier | 3 | 0 | 5/5 public tests | 10 |
| Symmetric Tree | Easy | 101. Symmetric Tree | earlier | none | 0 | 5/5 public tests | 10 |
| Path Sum | Easy | 112. Path Sum | earlier | none | 0 | 5/5 public tests | 10 |
| Count Complete Tree Nodes | Easy | 222. Count Complete Tree Nodes | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Average of Levels in Binary Tree | Easy | 637. Average of Levels in Binary Tree | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Minimum Absolute Difference in BST | Easy | 530. Minimum Absolute Difference in BST | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Convert Sorted Array to Binary Search Tree | Easy | 108. Convert Sorted Array to Binary Search Tree | earlier | none | 1 | 6/6 public tests | 10 |
| Balanced Binary Tree | Easy | 110. Balanced Binary Tree | restored | 3 | 0 | 5/5 public tests | 10 |
| Binary Tree Level Order Traversal | Medium | 102. Binary Tree Level Order Traversal | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| Binary Tree Right Side View | Medium | 199. Binary Tree Right Side View | earlier | 3 | 0 | 5/5 public tests | 10 |
| Binary Tree Zigzag Level Order Traversal | Medium | 103. Binary Tree Zigzag Level Order Traversal | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| Populating Next Right Pointers in Each Node II | Medium | 117. Populating Next Right Pointers in Each Node II | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Flatten Binary Tree to Linked List | Medium | 114. Flatten Binary Tree to Linked List | 2026-12-07 | 2 | 0 | 6/6 public tests | 10 |
| Validate Binary Search Tree | Medium | 98. Validate Binary Search Tree | earlier | none | 0 | 6/6 public tests | 10 |
| Kth Smallest Element in a BST | Medium | 230. Kth Smallest Element in a BST | earlier | none | 1 | 5/5 public tests | 10 |
| Binary Search Tree Iterator | Medium | 173. Binary Search Tree Iterator | 2026-12-07 | none | 0 | 5/5 public tests | 10 |
| Construct Binary Tree from Preorder and Inorder Traversal | Medium | 105. Construct Binary Tree from Preorder and Inorder Traversal | earlier | none | 0 | 5/5 public tests | 10 |
| Construct Binary Tree from Inorder and Postorder Traversal | Medium | 106. Construct Binary Tree from Inorder and Postorder Traversal | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Lowest Common Ancestor of a Binary Tree | Medium | 236. Lowest Common Ancestor of a Binary Tree | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Sum Root to Leaf Numbers | Medium | 129. Sum Root to Leaf Numbers | earlier | none | 0 | 5/5 public tests | 10 |
| Binary Tree Maximum Path Sum | Hard | 124. Binary Tree Maximum Path Sum | earlier | none | 0 | 6/6 public tests | 10 |
| Number of Islands | Medium | 200. Number of Islands | earlier | none | 0 | 6/6 public tests | 10 |
| Clone Graph | Medium | 133. Clone Graph | 2026-12-07 | 2, 3 | 0 | 7/7 public tests | 10 |
| Course Schedule | Medium | 207. Course Schedule | earlier | none | 0 | 6/6 public tests | 10 |
| Rotting Oranges | Medium | 994. Rotting Oranges | restored | none | 0 | 6/6 public tests | 10 |
| Network Delay Time | Medium | 743. Network Delay Time | restored | none | 0 | 5/5 public tests | 10 |
| Course Schedule II | Medium | 210. Course Schedule II | earlier | none | 0 | 6/6 public tests | 10 |
| Number of Connected Components in an Undirected Graph | Medium | 323. Number of Connected Components in an Undirected Graph | restored | none | 0 | 6/6 public tests | 10 |
| Surrounded Regions | Medium | 130. Surrounded Regions | earlier | none | 0 | 5/5 public tests | 10 |
| Word Ladder | Hard | 127. Word Ladder | earlier | none | 0 | 5/5 public tests | 10 |
| Implement Trie (Prefix Tree) | Medium | 208. Implement Trie (Prefix Tree) | earlier | none | 0 | 5/5 public tests | 10 |
| Design Add and Search Words Data Structure | Medium | 211. Design Add and Search Words Data Structure | earlier | none | 0 | 5/5 public tests | 10 |
| Word Search II | Hard | 212. Word Search II | earlier | none | 0 | 5/5 public tests | 10 |
| Last Stone Weight | Easy | 1046. Last Stone Weight | restored | none | 0 | 5/5 public tests | 10 |
| Kth Largest Element in an Array | Medium | 215. Kth Largest Element in an Array | earlier | none | 0 | 5/5 public tests | 10 |
| Top K Frequent Elements | Medium | 347. Top K Frequent Elements | restored | none | 0 | 5/5 public tests | 10 |
| Merge k Sorted Lists | Hard | 23. Merge k Sorted Lists | earlier | 2, 3 | 0 | 5/5 public tests | 10 |
| Find Median from Data Stream | Hard | 295. Find Median from Data Stream | earlier | none | 0 | 5/5 public tests | 10 |
| Subsets | Medium | 78. Subsets | restored | none | 0 | 5/5 public tests | 10 |
| Combinations | Medium | 77. Combinations | 2026-12-07 | none | 1 | 6/6 public tests | 10 |
| Permutations | Medium | 46. Permutations | earlier | none | 0 | 5/5 public tests | 10 |
| Combination Sum | Medium | 39. Combination Sum | earlier | none | 0 | 5/5 public tests | 10 |
| Letter Combinations of a Phone Number | Medium | 17. Letter Combinations of a Phone Number | earlier | none | 0 | 5/5 public tests | 10 |
| Generate Parentheses | Medium | 22. Generate Parentheses | earlier | 3, 4 | 0 | 5/5 public tests | 3 |
| Word Search | Medium | 79. Word Search | earlier | none | 0 | 5/5 public tests | 10 |
| N-Queens II | Hard | 52. N-Queens II | earlier | 3, 6 | 0 | 7/7 public tests | 2 |
| Best Time to Buy and Sell Stock II | Medium | 122. Best Time to Buy and Sell Stock II | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Jump Game | Medium | 55. Jump Game | earlier | none | 0 | 6/6 public tests | 10 |
| Jump Game II | Medium | 45. Jump Game II | earlier | none | 0 | 6/6 public tests | 10 |
| Gas Station | Medium | 134. Gas Station | earlier | none | 0 | 5/5 public tests | 10 |
| Climbing Stairs | Easy | 70. Climbing Stairs | earlier | 3 | 0 | 6/6 public tests | 10 |
| Longest Common Subsequence | Medium | 1143. Longest Common Subsequence | restored | none | 0 | 6/6 public tests | 10 |
| House Robber | Medium | 198. House Robber | earlier | none | 0 | 6/6 public tests | 10 |
| Triangle | Medium | 120. Triangle | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Coin Change | Medium | 322. Coin Change | earlier | none | 0 | 6/6 public tests | 10 |
| Longest Increasing Subsequence | Medium | 300. Longest Increasing Subsequence | earlier | none | 0 | 6/6 public tests | 10 |
| Longest Palindromic Substring | Medium | 5. Longest Palindromic Substring | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Edit Distance | Medium | 72. Edit Distance | earlier | none | 0 | 6/6 public tests | 10 |
| Interleaving String | Medium | 97. Interleaving String | 2026-12-07 | none | 0 | 8/8 public tests | 10 |
| Word Break | Medium | 139. Word Break | earlier | none | 0 | 6/6 public tests | 10 |
| Unique Paths II | Medium | 63. Unique Paths II | earlier | none | 0 | 6/6 public tests | 10 |
| Minimum Path Sum | Medium | 64. Minimum Path Sum | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Maximal Square | Medium | 221. Maximal Square | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Best Time to Buy and Sell Stock III | Hard | 123. Best Time to Buy and Sell Stock III | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Best Time to Buy and Sell Stock IV | Hard | 188. Best Time to Buy and Sell Stock IV | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Single Number | Easy | 136. Single Number | earlier | none | 0 | 5/5 public tests | 10 |
| Number of 1 Bits | Easy | 191. Number of 1 Bits | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Reverse Bits | Easy | 190. Reverse Bits | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Counting Bits | Easy | 338. Counting Bits | restored | none | 0 | 5/5 public tests | 10 |
| Single Number II | Medium | 137. Single Number II | 2026-12-07 | none | 0 | 6/6 public tests | 10 |
| Palindrome Number | Easy | 9. Palindrome Number | 2026-12-07 | none | 0 | 7/7 public tests | 10 |
| Missing Number | Easy | 268. Missing Number | restored | none | 0 | 5/5 public tests | 10 |
| Pow(x, n) | Medium | 50. Pow(x, n) | earlier | none | 1 | 6/6 public tests | 10 |
