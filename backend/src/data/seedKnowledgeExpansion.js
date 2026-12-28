const KnowledgeTopic = require('../models/KnowledgeTopic');

/**
 * 12 original, placement-focused Knowledge Hub expansion topics (orders 22–33).
 * Expands the Knowledge Hub from 21 → 33 topics without touching existing records.
 */
const SEED_KNOWLEDGE_EXPANSION = [
    {
        slug: 'arrays-prefix-sums-sliding-window',
        category: 'Core Computer Science',
        subject: 'DSA',
        title: 'Arrays, Prefix Sums & Sliding Window',
        level: 'beginner',
        order: 22,
        readMinutes: 9,
        summary:
            'Master contiguous-subarray patterns — prefix sums, two pointers, Kadane’s algorithm, and variable/fixed sliding windows — to turn O(n²) brute-force loops into O(n) solutions.',
        sections: [
            {
                heading: 'Prefix Sums & Range Queries',
                body: 'A prefix sum array stores cumulative totals up to each index so any subarray sum from index L to R can be computed in O(1) time via prefix[R] - prefix[L - 1]. Combined with a hash map of seen prefix sums, you can count subarrays matching any target sum in a single linear pass — even with negative numbers.',
                codeExample:
                    'function subarraySumCount(nums, target) {\n  const freq = new Map([[0, 1]]);\n  let sum = 0, count = 0;\n  for (const x of nums) {\n    sum += x;\n    count += freq.get(sum - target) || 0;\n    freq.set(sum, (freq.get(sum) || 0) + 1);\n  }\n  return count;\n}',
                language: 'javascript',
            },
            {
                heading: 'Sliding Window & Kadane’s Algorithm',
                body: 'Use a fixed-size window when the subarray length k is constant, and a variable-size window (expand right, shrink left while invalid) when all values are positive or a monotonic constraint holds. For maximum subarray sum with negative values, Kadane’s algorithm runs in O(n) time and O(1) space by choosing at each element whether to extend the current subarray or start fresh.',
                codeExample:
                    'function maxSubarraySum(nums) {\n  let best = nums[0], current = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    current = Math.max(nums[i], current + nums[i]);\n    best = Math.max(best, current);\n  }\n  return best;\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'When does sliding window fail for target-sum subarray problems?',
                answer: 'When the array contains negative numbers, expanding the window no longer monotonically increases the sum, so shrinking left may skip valid answers. Use a prefix-sum hash map instead.',
                frequent: true,
            },
            {
                question: 'What is the time and space complexity of Kadane’s algorithm?',
                answer: 'O(n) time because it scans the array once, and O(1) extra space since it tracks only the running sum and global maximum.',
                frequent: true,
            },
            {
                question: 'How do you handle all-negative arrays in Kadane’s algorithm?',
                answer: 'Initialize both current and best to nums[0] (not 0) so the largest single negative element is returned instead of an empty subarray.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which technique counts subarrays equal to K when negative numbers are present?',
                options: ['Fixed sliding window', 'Prefix sum with hash map', 'Binary search on array', 'Greedy sorting'],
                correctIndex: 1,
                explanation: 'Prefix sums paired with a frequency map handle negative values in O(n) time.',
            },
            {
                prompt: 'What is the space complexity of computing range sums using a prefix sum array?',
                options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
                correctIndex: 2,
                explanation: 'Storing cumulative sums for n elements requires O(n) auxiliary space.',
            },
            {
                prompt: 'In Kadane’s algorithm, initializing best to 0 breaks on which input?',
                options: ['Sorted arrays', 'Arrays with duplicates', 'All-negative arrays', 'Single positive element'],
                correctIndex: 2,
                explanation: 'With all negative numbers, initializing to 0 wrongly returns 0 instead of the maximum element.',
            },
        ],
        keyTakeaways: [
            'Prefix sum answers range sum queries in O(1) after O(n) preprocessing.',
            'Sliding window requires a monotonic constraint; negative values break sum-based windows.',
            'Kadane’s algorithm finds the maximum contiguous subarray sum in O(n) time and O(1) space.',
            'Always seed the prefix-sum map with { 0: 1 } to count subarrays starting at index 0.',
        ],
        relatedSlugs: ['dsa-complexity-patterns', 'linked-lists-stacks-queues', 'dynamic-programming-greedy-essentials'],
    },
    {
        slug: 'linked-lists-stacks-queues',
        category: 'Core Computer Science',
        subject: 'DSA',
        title: 'Linked Lists, Stacks & Queues',
        level: 'beginner',
        order: 23,
        readMinutes: 9,
        summary:
            'Understand pointer manipulation, fast-and-slow cycle detection, monotonic stacks for next-greater problems, and deque-based queue optimization.',
        sections: [
            {
                heading: 'Fast & Slow Pointers in Linked Lists',
                body: 'Floyd’s Tortoise and Hare technique uses two pointers moving at 1x and 2x speed. It solves middle-node lookup, cycle detection, and cycle-entry discovery in O(n) time and O(1) space. Using a dummy head node eliminates edge-case bugs when modifying or deleting the first node.',
                codeExample:
                    'function hasCycle(head) {\n  let slow = head, fast = head;\n  while (fast && fast.next) {\n    slow = slow.next;\n    fast = fast.next.next;\n    if (slow === fast) return true;\n  }\n  return false;\n}',
                language: 'javascript',
            },
            {
                heading: 'Monotonic Stacks & Deques',
                body: 'A monotonic stack maintains elements in strictly increasing or decreasing order. Each index is pushed once and popped at most once, guaranteeing O(n) total work for problems like Next Greater Element, Daily Temperatures, and Largest Rectangle in Histogram. A monotonic deque similarly computes sliding-window maximums in O(n).',
                codeExample:
                    'function nextGreater(nums) {\n  const res = Array(nums.length).fill(-1);\n  const stack = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (stack.length && nums[i] > nums[stack[stack.length - 1]]) {\n      res[stack.pop()] = nums[i];\n    }\n    stack.push(i);\n  }\n  return res;\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'Why use a dummy head node in linked list problems?',
                answer: 'It provides a stable previous pointer before the real head, eliminating separate conditional branches for inserting or deleting the first node.',
                frequent: true,
            },
            {
                question: 'Why is a monotonic stack O(n) despite having a nested while loop?',
                answer: 'Each element is pushed onto the stack once and popped at most once, so the inner while loop executes at most n times in total across the whole run.',
                frequent: true,
            },
            {
                question: 'How do you implement an LRU Cache in O(1) per operation?',
                answer: 'Combine a Hash Map (key → node) for O(1) lookup with a Doubly Linked List ordered by recency for O(1) promotion and eviction.',
                frequent: true,
            },
        ],
        quiz: [
            {
                prompt: 'Which data structure pair powers an O(1) LRU Cache?',
                options: ['Stack + Array', 'Hash Map + Doubly Linked List', 'Min-Heap + Queue', 'BST + Hash Set'],
                correctIndex: 1,
                explanation: 'Hash Map provides O(1) lookup while a Doubly Linked List supports O(1) node moves and tail eviction.',
            },
            {
                prompt: 'What is the extra space complexity of Floyd’s cycle detection algorithm?',
                options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
                correctIndex: 0,
                explanation: 'Floyd’s algorithm uses only two pointers — slow and fast.',
            },
            {
                prompt: 'Which pattern solves Next Greater Element in O(n) time?',
                options: ['Recursion', 'Monotonic stack', 'Merge sort', 'Prefix sum'],
                correctIndex: 1,
                explanation: 'A decreasing monotonic stack resolves each element’s next greater value as soon as a larger item arrives.',
            },
        ],
        keyTakeaways: [
            'Dummy head nodes simplify linked-list insertions and deletions at index 0.',
            'Floyd’s fast/slow pointers detect cycles and find the middle node in O(1) space.',
            'Monotonic stacks run in amortized O(n) because every element enters and leaves at most once.',
            'Hash Map + Doubly Linked List is the classic O(1) LRU Cache blueprint.',
        ],
        relatedSlugs: ['arrays-prefix-sums-sliding-window', 'trees-bst-graph-traversals', 'dsa-complexity-patterns'],
    },
    {
        slug: 'trees-bst-graph-traversals',
        category: 'Core Computer Science',
        subject: 'DSA',
        title: 'Trees, BSTs & Graph Traversals',
        level: 'intermediate',
        order: 24,
        readMinutes: 11,
        summary:
            'Build intuition for DFS/BFS traversals, Binary Search Tree invariants, topological sorting, and shortest-path algorithms commonly tested in product-company interviews.',
        sections: [
            {
                heading: 'Tree Traversals & BST Properties',
                body: 'Inorder traversal (Left → Root → Right) of a valid BST always yields keys in sorted order. Validate a BST by passing strict (min, max) bounds down the recursion — checking only direct children misses deeper violations. Use BFS (queue) for level-order traversal and DFS (recursion/stack) for path sums, height, and Lowest Common Ancestor.',
                codeExample:
                    'function isValidBST(node, min = -Infinity, max = Infinity) {\n  if (!node) return true;\n  if (node.val <= min || node.val >= max) return false;\n  return isValidBST(node.left, min, node.val) &&\n         isValidBST(node.right, node.val, max);\n}',
                language: 'javascript',
            },
            {
                heading: 'Graph BFS, Topological Sort & Shortest Paths',
                body: 'For unweighted graphs, BFS guarantees the shortest path by edge count in O(V + E). For directed acyclic graphs (DAGs), Kahn’s algorithm computes a topological ordering using in-degrees — and also detects cycles if fewer than V nodes are processed. For non-negative weighted edges, Dijkstra’s algorithm with a min-heap runs in O((V + E) log V).',
                codeExample:
                    'function bfsShortestPath(adj, start, target) {\n  const queue = [[start, 0]];\n  const seen = new Set([start]);\n  while (queue.length) {\n    const [u, dist] = queue.shift();\n    if (u === target) return dist;\n    for (const v of adj[u] || []) {\n      if (!seen.has(v)) {\n        seen.add(v);\n        queue.push([v, dist + 1]);\n      }\n    }\n  }\n  return -1;\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'Why does Dijkstra’s algorithm fail with negative edge weights?',
                answer: 'Dijkstra greedily finalizes the closest unvisited node assuming future paths can only add non-negative weight. A negative edge later could produce a shorter path to an already finalized node; use Bellman-Ford instead.',
                frequent: true,
            },
            {
                question: 'How do you detect a cycle in a directed graph?',
                answer: 'Use DFS with three states (unvisited, visiting on current recursion stack, visited) or Kahn’s BFS topological sort (a cycle exists if processed nodes < total vertices).',
                frequent: true,
            },
            {
                question: 'Which traversal gives sorted output for a Binary Search Tree?',
                answer: 'Inorder traversal visits left subtree, root, then right subtree, producing keys in non-decreasing sorted order.',
                frequent: true,
            },
        ],
        quiz: [
            {
                prompt: 'Which algorithm finds shortest paths in an unweighted graph?',
                options: ['DFS', 'BFS', 'Kruskal’s', 'Inorder traversal'],
                correctIndex: 1,
                explanation: 'BFS explores nodes in increasing distance layers from the source.',
            },
            {
                prompt: 'What condition indicates a cycle during Kahn’s topological sort?',
                options: ['Queue becomes empty', 'Processed count < V', 'In-degree equals 1', 'Graph is disconnected'],
                correctIndex: 1,
                explanation: 'Nodes inside a cycle never reach in-degree 0, so fewer than V nodes are popped.',
            },
            {
                prompt: 'What happens when you check only node.left < node < node.right for BST validation?',
                options: ['Always correct', 'Fails on deeper subtree violations', 'Runs in O(n²)', 'Requires BFS'],
                correctIndex: 1,
                explanation: 'A node in the left subtree could still exceed an ancestor’s value; pass (min, max) bounds down.',
            },
        ],
        keyTakeaways: [
            'Validate BSTs with propagated (min, max) range bounds, not local child comparisons.',
            'BFS solves unweighted shortest paths in O(V + E); Dijkstra handles non-negative weights.',
            'Kahn’s algorithm solves both topological ordering and cycle detection on DAGs.',
            'Always maintain a visited set on graphs to prevent infinite loops.',
        ],
        relatedSlugs: ['linked-lists-stacks-queues', 'dynamic-programming-greedy-essentials', 'dsa-complexity-patterns'],
    },
    {
        slug: 'dynamic-programming-greedy-essentials',
        category: 'Core Computer Science',
        subject: 'DSA',
        title: 'Dynamic Programming & Greedy Essentials',
        level: 'advanced',
        order: 25,
        readMinutes: 12,
        summary:
            'Learn how to spot overlapping subproblems and optimal substructure, transition from recursion to memoization and tabulation, and recognize when greedy beats DP.',
        sections: [
            {
                heading: 'The 4-Step DP Framework',
                body: 'Every DP problem becomes manageable when you define four things explicitly: (1) State — what dp[i] or dp[i][w] represents; (2) Transition — how to build it from smaller states; (3) Base cases — trivial starting answers; and (4) Computation order / space optimization. Start top-down with memoization, then convert to bottom-up tabulation if stack depth or performance matters.',
                codeExample:
                    'function knapsack01(weights, values, cap) {\n  const dp = Array(cap + 1).fill(0);\n  for (let i = 0; i < weights.length; i++) {\n    for (let w = cap; w >= weights[i]; w--) {\n      dp[w] = Math.max(dp[w], dp[w - weights[i]] + values[i]);\n    }\n  }\n  return dp[cap];\n}',
                language: 'javascript',
            },
            {
                heading: 'Greedy vs. Dynamic Programming',
                body: 'Greedy algorithms make the locally optimal choice at each step and never backtrack — ideal for Activity Selection (sort by end time), Minimum Platforms, and Fractional Knapsack. DP explores all valid subproblem combinations and is required when a local choice can hurt the global optimum (e.g., 0/1 Knapsack, Coin Change with arbitrary denominations).',
                codeExample:
                    'function maxNonOverlapping(intervals) {\n  intervals.sort((a, b) => a[1] - b[1]);\n  let count = 0, lastEnd = -Infinity;\n  for (const [start, end] of intervals) {\n    if (start >= lastEnd) {\n      count++;\n      lastEnd = end;\n    }\n  }\n  return count;\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'Why does the 1D 0/1 Knapsack loop iterate capacity backwards?',
                answer: 'Iterating from cap down to weights[i] ensures each item is considered at most once per row instead of reusing updated values from the same item (which would solve Unbounded Knapsack).',
                frequent: true,
            },
            {
                question: 'What is the difference between memoization and tabulation?',
                answer: 'Memoization is top-down recursion with caching (computes only needed states). Tabulation is bottom-up iteration filling a table (no recursion stack overhead, easier to optimize space).',
                frequent: true,
            },
            {
                question: 'How do you prove a problem can be solved greedily?',
                answer: 'Show the greedy-choice property (a locally optimal choice belongs to some global optimum) and optimal substructure — often demonstrated via an exchange argument.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which problem requires DP rather than greedy for arbitrary denominations?',
                options: ['Fractional Knapsack', 'Activity Selection', '0/1 Knapsack', 'Merging sorted intervals'],
                correctIndex: 2,
                explanation: '0/1 Knapsack forbids taking fractions, so greedy value/weight ratio can miss the global optimum.',
            },
            {
                prompt: 'In Activity Selection, sorting intervals by which field yields the optimal greedy choice?',
                options: ['Start time ascending', 'End time ascending', 'Duration descending', 'Start time descending'],
                correctIndex: 1,
                explanation: 'Finishing earliest leaves maximum room for subsequent non-overlapping intervals.',
            },
            {
                prompt: 'Which two properties justify applying Dynamic Programming?',
                options: ['Sorting and hashing', 'Overlapping subproblems and optimal substructure', 'Linearity and symmetry', 'Connectedness and acyclicity'],
                correctIndex: 1,
                explanation: 'DP avoids recomputing overlapping subproblems while combining optimal sub-results.',
            },
        ],
        keyTakeaways: [
            'Define state, transition, base cases, and iteration order before writing DP code.',
            'Iterate capacity backwards in 1D 0/1 Knapsack to avoid reusing the same item.',
            'Use greedy for Fractional Knapsack and interval scheduling; use DP when local choices fail.',
            'Bottom-up tabulation removes recursion overhead and simplifies space compression.',
        ],
        relatedSlugs: ['arrays-prefix-sums-sliding-window', 'trees-bst-graph-traversals', 'dsa-complexity-patterns'],
    },
    {
        slug: 'dbms-indexing-concurrency-control',
        category: 'Core Computer Science',
        subject: 'DBMS',
        title: 'Indexing, Transactions & Concurrency Control',
        level: 'intermediate',
        order: 26,
        readMinutes: 10,
        summary:
            'Deep dive into B+ tree indexes, clustered vs. non-clustered storage, ACID isolation levels, read phenomena, locking, and MVCC used in modern relational databases.',
        sections: [
            {
                heading: 'B+ Tree Indexing & Trade-offs',
                body: 'Databases store B+ tree indexes so lookups, range scans, and ORDER BY clauses run in O(log n) disk reads instead of O(n) full table scans. A clustered index defines the physical order of table rows (typically the primary key — only one per table). Secondary (non-clustered) indexes store key values and pointers back to rows; covering indexes include all queried columns to avoid extra lookups. Trade-off: every index speeds reads but slows INSERT/UPDATE/DELETE and consumes disk space.',
                codeExample:
                    '-- Composite index follows the leftmost prefix rule\nCREATE INDEX idx_orders_user_date ON orders (user_id, created_at DESC);\n\n-- Uses index efficiently:\nSELECT id, total FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 10;',
                language: 'sql',
            },
            {
                heading: 'Isolation Levels, Locks & MVCC',
                body: 'SQL defines four isolation levels to balance correctness and concurrency: Read Uncommitted (allows dirty reads), Read Committed (prevents dirty reads; default in PostgreSQL), Repeatable Read (prevents non-repeatable reads; default in MySQL InnoDB), and Serializable (prevents phantom reads). Modern engines use Multi-Version Concurrency Control (MVCC) so readers see a consistent snapshot without blocking writers.',
                codeExample:
                    '-- Check query execution plan in PostgreSQL / MySQL\nEXPLAIN ANALYZE\nSELECT * FROM orders WHERE user_id = 42 AND status = \'paid\';',
                language: 'sql',
            },
        ],
        interviewQA: [
            {
                question: 'Why do databases prefer B+ trees over standard binary search trees or hash indexes?',
                answer: 'B+ trees have high branching factor (shallow height = fewer disk I/Os) and link leaf nodes sequentially, making both equality and range queries fast. Hash indexes cannot efficiently serve range scans.',
                frequent: true,
            },
            {
                question: 'What is the difference between a dirty read, non-repeatable read, and phantom read?',
                answer: 'Dirty read reads uncommitted changes from another transaction. Non-repeatable read sees a different value when re-reading the same row. Phantom read sees newly inserted/deleted rows matching the same range query.',
                frequent: true,
            },
            {
                question: 'What is the leftmost prefix rule for composite indexes?',
                answer: 'An index on (A, B, C) speeds up queries filtering by (A), (A, B), or (A, B, C), but generally not queries filtering only on (B) or (C).',
                frequent: true,
            },
        ],
        quiz: [
            {
                prompt: 'How many clustered indexes can a single relational table typically have?',
                options: ['Zero', 'One', 'Two', 'Unlimited'],
                correctIndex: 1,
                explanation: 'Rows can only be physically ordered in one way on disk.',
            },
            {
                prompt: 'Which anomaly occurs when a transaction reads uncommitted data from another transaction?',
                options: ['Phantom read', 'Dirty read', 'Deadlock', 'Write skew'],
                correctIndex: 1,
                explanation: 'Dirty reads expose changes that might later be rolled back.',
            },
            {
                prompt: 'Why does MVCC improve read performance?',
                options: ['It removes all indexes', 'Readers do not block writers using snapshots', 'It disables ACID', 'It runs queries in parallel automatically'],
                correctIndex: 1,
                explanation: 'MVCC serves consistent historical row versions to readers without acquiring blocking read locks.',
            },
        ],
        keyTakeaways: [
            'B+ trees excel at both point lookups and range scans because leaf nodes are linked.',
            'Indexes accelerate reads at the cost of extra storage and slower writes.',
            'Know all 4 SQL isolation levels and which anomaly (dirty, non-repeatable, phantom) each prevents.',
            'MVCC lets readers and writers proceed concurrently without blocking each other.',
        ],
        relatedSlugs: ['dbms-acid-normalization', 'sql-subqueries-ctes-optimization', 'system-design-scalability-basics'],
    },
    {
        slug: 'sql-subqueries-ctes-optimization',
        category: 'Core Computer Science',
        subject: 'SQL',
        title: 'Subqueries, CTEs & Query Optimization',
        level: 'intermediate',
        order: 27,
        readMinutes: 9,
        summary:
            'Write readable, maintainable analytical SQL using Common Table Expressions, correlated subqueries, EXISTS vs IN, and practical query tuning techniques.',
        sections: [
            {
                heading: 'CTEs vs. Subqueries',
                body: 'A Common Table Expression (WITH clause) breaks complex multi-step aggregations into named, readable blocks and can even recurse (e.g., org charts or category trees). Use EXISTS instead of IN when checking membership against a large correlated subquery, because EXISTS short-circuits on the first matching row and handles NULLs safely.',
                codeExample:
                    'WITH ranked_scores AS (\n  SELECT student_id, topic, score,\n         ROW_NUMBER() OVER (PARTITION BY topic ORDER BY score DESC) AS rn\n  FROM attempts\n)\nSELECT student_id, topic, score\nFROM ranked_scores\nWHERE rn <= 3;',
                language: 'sql',
            },
            {
                heading: 'Practical Query Optimization Checklist',
                body: 'Avoid SELECT * in production APIs to cut I/O and enable covering indexes. Keep indexed columns unwrapped in WHERE clauses (write created_at >= ... rather than YEAR(created_at) = 2026 so the index remains usable). Paginate large result sets with keyset (cursor) pagination instead of huge OFFSET values, and watch out for N+1 queries inside application loops.',
                codeExample:
                    '-- SARGable (uses index on created_at)\nSELECT id, email FROM users\nWHERE created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\';',
                language: 'sql',
            },
        ],
        interviewQA: [
            {
                question: 'What is the difference between WHERE and HAVING?',
                answer: 'WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY has run.',
                frequent: true,
            },
            {
                question: 'Why can NOT IN behave unexpectedly when NULL values exist?',
                answer: 'In SQL three-valued logic, x NOT IN (1, NULL) evaluates to UNKNOWN for every non-matching value and returns zero rows. Prefer NOT EXISTS for reliable anti-joins.',
                frequent: true,
            },
            {
                question: 'Why is cursor (keyset) pagination faster than large OFFSET pagination?',
                answer: 'OFFSET N forces the database to scan and discard N rows before returning the next page. Keyset pagination jumps directly using an indexed WHERE id > last_id.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which clause filters aggregated rows after GROUP BY?',
                options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
                correctIndex: 1,
                explanation: 'HAVING applies conditions to groups created by GROUP BY.',
            },
            {
                prompt: 'Why is WHERE YEAR(created_at) = 2026 discouraged on large tables?',
                options: ['Syntax error', 'Prevents direct use of a B+ tree index on created_at', 'Drops NULL rows', 'Forces sorting'],
                correctIndex: 1,
                explanation: 'Wrapping an indexed column in a function makes the predicate non-SARGable.',
            },
            {
                prompt: 'Which operator is safest for anti-joins when the subquery may contain NULLs?',
                options: ['NOT IN', 'NOT EXISTS', '!= ALL', 'LIKE'],
                correctIndex: 1,
                explanation: 'NOT EXISTS checks row presence directly and avoids NULL three-valued logic traps.',
            },
        ],
        keyTakeaways: [
            'Use CTEs (WITH) to make layered SQL queries readable and testable.',
            'Prefer NOT EXISTS over NOT IN whenever NULL values might appear.',
            'Keep indexed columns bare in WHERE predicates so the query planner can use the index.',
            'Keyset pagination scales better than large OFFSET queries.',
        ],
        relatedSlugs: ['sql-queries-joins', 'dbms-indexing-concurrency-control', 'system-design-scalability-basics'],
    },
    {
        slug: 'os-scheduling-deadlocks-virtual-memory',
        category: 'Core Computer Science',
        subject: 'OS',
        title: 'CPU Scheduling, Deadlocks & Virtual Memory',
        level: 'intermediate',
        order: 28,
        readMinutes: 10,
        summary:
            'Core operating systems interview concepts: scheduling trade-offs, Coffman deadlock conditions, paging, TLB hits, page-replacement policies, and thrashing.',
        sections: [
            {
                heading: 'CPU Scheduling & Deadlock Conditions',
                body: 'Schedulers balance turnaround time, waiting time, response time, and fairness: FCFS is simple but suffers from the convoy effect; SJF minimizes average waiting time (but can starve long jobs); Round Robin guarantees responsive time-sharing using a fixed time quantum. A deadlock requires all four Coffman conditions simultaneously: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait — breaking any single condition prevents deadlocks.',
                codeExample:
                    '// Classic deadlock prevention: enforce a global lock acquisition order\n// Always acquire lockA before lockB across every thread\nfunction transfer(from, to, amount) {\n  const [first, second] = from.id < to.id ? [from, to] : [to, from];\n  lock(first); lock(second);\n  try { from.balance -= amount; to.balance += amount; }\n  finally { unlock(second); unlock(first); }\n}',
                language: 'javascript',
            },
            {
                heading: 'Virtual Memory, Paging & Thrashing',
                body: 'Virtual memory isolates processes and lets programs exceed physical RAM by splitting memory into fixed-size pages mapped to physical frames via a page table. A Translation Lookaside Buffer (TLB) caches recent virtual-to-physical mappings for fast address translation. When a page isn’t in RAM, a page fault loads it from disk using policies like LRU or Clock. If active working sets exceed RAM, the system spends more time swapping than executing — a collapse known as thrashing.',
                codeExample:
                    '// Effective Access Time (EAT) with TLB\n// TLB lookup = 10ns, RAM = 100ns, hit rate = 95%\n// EAT = 0.95 * (10 + 100) + 0.05 * (10 + 100 + 100) = 115ns',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'Name the four necessary Coffman conditions for a deadlock.',
                answer: 'Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. All four must hold at the same time for deadlock to occur.',
                frequent: true,
            },
            {
                question: 'What is thrashing and how does an OS recover from it?',
                answer: 'Thrashing occurs when processes constantly fault and swap pages because total working sets exceed RAM. The OS reduces the degree of multiprogramming (suspending some processes) or allocates more frames.',
                frequent: true,
            },
            {
                question: 'How does paging avoid external fragmentation?',
                answer: 'Every page and physical frame has the exact same fixed size, so any free frame can satisfy any page request. Only small internal fragmentation can occur in a process’s last page.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which scheduling algorithm is prone to the convoy effect?',
                options: ['Round Robin', 'FCFS', 'Shortest Remaining Time First', 'Multilevel Feedback Queue'],
                correctIndex: 1,
                explanation: 'In FCFS, a single long CPU-bound job blocks all short jobs waiting behind it.',
            },
            {
                prompt: 'Acquiring locks in a strict global ID order breaks which Coffman condition?',
                options: ['Mutual Exclusion', 'No Preemption', 'Circular Wait', 'Starvation'],
                correctIndex: 2,
                explanation: 'Global ordering makes it impossible for a cycle of threads to wait on each other.',
            },
            {
                prompt: 'What hardware structure speeds up virtual-to-physical address translation?',
                options: ['DMA controller', 'TLB', 'Interrupt vector', 'Disk cache'],
                correctIndex: 1,
                explanation: 'The Translation Lookaside Buffer caches recent page-table entries inside the CPU.',
            },
        ],
        keyTakeaways: [
            'SJF minimizes average waiting time; Round Robin excels at interactive responsiveness.',
            'Break any one of the 4 Coffman conditions to prevent deadlock.',
            'Paging eliminates external fragmentation; TLB makes address translation fast.',
            'Thrashing signals working sets exceed available RAM.',
        ],
        relatedSlugs: ['operating-systems-core', 'computer-networks-tcp-http-dns-tls', 'system-design-scalability-basics'],
    },
    {
        slug: 'computer-networks-tcp-http-dns-tls',
        category: 'Core Computer Science',
        subject: 'CN',
        title: 'TCP/IP, HTTP/HTTPS, DNS & TLS Handshake',
        level: 'intermediate',
        order: 29,
        readMinutes: 10,
        summary:
            'Trace every step of what happens when you type a URL in a browser: DNS resolution, TCP 3-way handshake, TLS encryption, HTTP/2 multiplexing, and connection teardown.',
        sections: [
            {
                heading: 'DNS, TCP Handshake & Congestion Control',
                body: 'First, DNS resolves a domain name to an IP address via cache → recursive resolver → root → TLD → authoritative server. Next, TCP establishes a reliable full-duplex channel using a 3-way handshake: SYN → SYN-ACK → ACK. To avoid overwhelming the network, TCP uses flow control (receiver window) and congestion control (slow start, congestion avoidance, fast retransmit).',
                codeExample:
                    'Client ──── SYN (seq=x) ──────────────▶ Server\nClient ◀─── SYN-ACK (seq=y, ack=x+1) ─ Server\nClient ──── ACK (ack=y+1) ────────────▶ Server\n[Reliable byte stream established]',
                language: 'text',
            },
            {
                heading: 'TLS Handshake & HTTP Evolution',
                body: 'HTTPS wraps HTTP inside TLS. During the TLS handshake, the client verifies the server’s X.509 certificate, negotiates cipher suites, and uses asymmetric cryptography to securely exchange a fast symmetric session key. HTTP/1.1 suffered from head-of-line blocking over multiple TCP connections; HTTP/2 introduced binary framing and multiplexing over one connection; HTTP/3 moves to QUIC over UDP for faster handshakes and zero TCP head-of-line blocking.',
                codeExample:
                    'GET /api/health HTTP/1.1\nHost: api.example.com\nAccept: application/json\n\nHTTP/1.1 200 OK\nContent-Type: application/json\nStrict-Transport-Security: max-age=31536000',
                language: 'http',
            },
        ],
        interviewQA: [
            {
                question: 'Why does HTTPS use both asymmetric and symmetric encryption?',
                answer: 'Asymmetric cryptography (RSA/ECDHE) solves key exchange and server authentication securely without a pre-shared secret, while symmetric encryption (AES-GCM) is orders of magnitude faster for bulk data transfer.',
                frequent: true,
            },
            {
                question: 'TCP vs UDP — when do you choose UDP?',
                answer: 'Choose UDP when low latency matters more than guaranteed delivery of every packet — e.g., DNS lookups, live video/voice streaming, gaming, and HTTP/3 (QUIC).',
                frequent: true,
            },
            {
                question: 'What is the difference between flow control and congestion control?',
                answer: 'Flow control prevents a fast sender from overflowing a slow receiver’s buffer (advertised window). Congestion control prevents senders from overloading intermediate routers and links.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'What is the correct sequence of the TCP 3-way handshake?',
                options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'HELLO → OK → ACK', 'SYN → ACK → DATA'],
                correctIndex: 1,
                explanation: 'Both sides synchronize initial sequence numbers using SYN, SYN-ACK, and ACK.',
            },
            {
                prompt: 'HTTP/3 runs on top of which transport protocol?',
                options: ['TCP', 'QUIC over UDP', 'ICMP', 'SCTP'],
                correctIndex: 1,
                explanation: 'QUIC runs over UDP and integrates TLS 1.3 with independent multiplexed streams.',
            },
            {
                prompt: 'Which encryption type carries the bulk payload after the TLS handshake completes?',
                options: ['Symmetric encryption', 'Asymmetric encryption', 'Plain Base64', 'Hashing only'],
                correctIndex: 0,
                explanation: 'Symmetric ciphers like AES-GCM are far faster once the session key is negotiated.',
            },
        ],
        keyTakeaways: [
            'DNS translates domain names to IPs before TCP/UDP communication begins.',
            'TCP guarantees order and reliability via 3-way handshake, ACKs, and congestion control.',
            'TLS combines asymmetric auth/key exchange with fast symmetric bulk encryption.',
            'HTTP/2 multiplexes streams on TCP; HTTP/3 uses QUIC over UDP.',
        ],
        relatedSlugs: ['computer-networks-fundamentals', 'rest-api-design-principles', 'system-design-high-traffic'],
    },
    {
        slug: 'oop-design-patterns-relationships',
        category: 'Core Computer Science',
        subject: 'OOP',
        title: 'Design Patterns & Class Relationships',
        level: 'intermediate',
        order: 30,
        readMinutes: 9,
        summary:
            'Understand association, aggregation, composition vs. inheritance, and the most frequently asked GoF patterns (Singleton, Factory, Strategy, Observer) in placement interviews.',
        sections: [
            {
                heading: 'Association, Aggregation & Composition',
                body: 'Inheritance models an "is-a" relationship and tightly couples subclasses to parent internals. Prefer composition ("has-a") for flexibility. Aggregation is a weak "has-a" where child objects outlive the parent (e.g., Department → Teacher), whereas composition is a strong "has-a" where the child’s lifecycle depends on the parent (e.g., House → Room).',
                codeExample:
                    '// Strategy Pattern: swap algorithms cleanly without giant if/else chains\nconst pricingStrategies = {\n  standard: (amount) => amount,\n  student: (amount) => amount * 0.8,\n  festival: (amount) => amount * 0.7,\n};\nfunction checkout(amount, tier = \'standard\') {\n  return (pricingStrategies[tier] || pricingStrategies.standard)(amount);\n}',
                language: 'javascript',
            },
            {
                heading: 'Core Patterns to Know for Interviews',
                body: 'Creational: Singleton (one shared instance — e.g., config/logger) and Factory (centralizes object creation without exposing concrete classes). Behavioral: Strategy (interchangeable algorithms at runtime) and Observer (publish/subscribe event updates). Structural: Adapter (bridges incompatible interfaces) and Decorator (adds behavior dynamically without subclass explosion).',
                codeExample:
                    '// Simple Factory Pattern\nfunction createNotifier(channel) {\n  if (channel === \'email\') return { send: (m) => `Email: ${m}` };\n  if (channel === \'sms\') return { send: (m) => `SMS: ${m}` };\n  throw new Error(`Unsupported channel: ${channel}`);\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'Why is "composition over inheritance" recommended?',
                answer: 'Inheritance exposes parent implementation details and creates rigid hierarchies. Composition lets you swap or combine behaviors at runtime without fragile base-class bugs.',
                frequent: true,
            },
            {
                question: 'Give a real-world example of the Observer pattern.',
                answer: 'Event listeners in browsers, React state/context subscriptions, and message queues where multiple subscribers react automatically whenever a publisher emits an event.',
                frequent: true,
            },
            {
                question: 'What is the difference between Factory and Strategy patterns?',
                answer: 'Factory is creational — it decides which object to instantiate. Strategy is behavioral — it selects which interchangeable algorithm or behavior to run.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which relationship means a child object cannot meaningfully exist without its parent?',
                options: ['Association', 'Aggregation', 'Composition', 'Dependency'],
                correctIndex: 2,
                explanation: 'Composition represents strong ownership and tied lifecycles.',
            },
            {
                prompt: 'Which GoF pattern allows swapping algorithms dynamically at runtime?',
                options: ['Singleton', 'Strategy', 'Builder', 'Prototype'],
                correctIndex: 1,
                explanation: 'Strategy encapsulates interchangeable behaviors behind a common interface.',
            },
            {
                prompt: 'Which pattern bridges two incompatible interfaces?',
                options: ['Adapter', 'Observer', 'Singleton', 'Factory'],
                correctIndex: 0,
                explanation: 'Adapter wraps an existing class to expose the interface a client expects.',
            },
        ],
        keyTakeaways: [
            'Favor composition ("has-a") over deep inheritance hierarchies ("is-a").',
            'Aggregation = independent lifecycle; Composition = dependent lifecycle.',
            'Factory creates objects; Strategy swaps algorithms; Observer broadcasts state changes.',
            'Use patterns to simplify real change points — never force them where plain functions suffice.',
        ],
        relatedSlugs: ['oop-solid-principles', 'software-engineering-sdlc', 'system-design-scalability-basics'],
    },
    {
        slug: 'system-design-scalability-basics',
        category: 'System Design',
        subject: 'System Design',
        title: 'Scalability Basics: Caching, Load Balancing & Sharding',
        level: 'intermediate',
        order: 31,
        readMinutes: 10,
        summary:
            'Core distributed-system building blocks: vertical vs. horizontal scaling, load balancers, caching strategies, database replication/sharding, CDNs, and consistent hashing.',
        sections: [
            {
                heading: 'Scaling Stateless Services & Load Balancing',
                body: 'Vertical scaling (bigger CPU/RAM) hits hardware limits quickly. Horizontal scaling runs multiple stateless server instances behind a Load Balancer (Nginx, ALB, Cloudflare). Keep session state out of server RAM (use JWTs or Redis) so any node can serve any request. Common routing algorithms include Round Robin, Least Connections, and IP Hash.',
                codeExample:
                    'Users ──▶ CDN (static assets)\n  │\n  ▼\nLoad Balancer (TLS termination, health checks)\n  ├──▶ App Server 1 ──┐\n  ├──▶ App Server 2 ──┼──▶ Redis Cache ──▶ Primary DB (writes)\n  └──▶ App Server 3 ──┘                      └──▶ Read Replicas (reads)',
                language: 'text',
            },
            {
                heading: 'Caching Patterns & Database Sharding',
                body: 'Cache-aside (lazy loading) checks Redis first, queries DB on a miss, and populates the cache with a TTL. Write-through writes to cache and DB together (lower stale-read risk, higher write latency). When a single DB cannot hold all data or write volume, shard horizontally across partitions using a well-chosen shard key. Consistent hashing minimizes key movement when shards are added or removed.',
                codeExample:
                    'async function getUserCached(id, cache, db) {\n  const hit = await cache.get(`user:${id}`);\n  if (hit) return JSON.parse(hit);\n  const user = await db.findUserById(id);\n  if (user) await cache.set(`user:${id}`, JSON.stringify(user), { EX: 300 });\n  return user;\n}',
                language: 'javascript',
            },
        ],
        interviewQA: [
            {
                question: 'What is the difference between a read replica and database sharding?',
                answer: 'Read replicas copy the entire dataset to scale read throughput. Sharding splits different subsets of rows across multiple databases to scale both storage and write throughput.',
                frequent: true,
            },
            {
                question: 'Why use consistent hashing instead of simple modulo hashing?',
                answer: 'With hash(key) % N, changing N remaps almost every key. Consistent hashing places nodes and keys on a ring so adding/removing a node remaps only ~1/N of keys.',
                frequent: true,
            },
            {
                question: 'What is cache stampede and how do you prevent it?',
                answer: 'When a hot key expires, thousands of requests hit the DB simultaneously. Prevent it using request coalescing (mutex/singleflight), jittered TTLs, or background pre-warming.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'Which component enables horizontal scaling of stateless backend servers?',
                options: ['Single local file', 'Load balancer', 'Larger monitor', 'Cron job'],
                correctIndex: 1,
                explanation: 'A load balancer distributes incoming traffic evenly across healthy server instances.',
            },
            {
                prompt: 'Which caching strategy checks the cache first and populates it only on a cache miss?',
                options: ['Write-behind', 'Cache-aside', 'Read-only mirror', 'Sharding'],
                correctIndex: 1,
                explanation: 'Cache-aside (lazy loading) avoids caching unused rows and keeps TTLs simple.',
            },
            {
                prompt: 'What problem does consistent hashing primarily minimize?',
                options: ['SSL errors', 'Key remapping when nodes join or leave', 'SQL injection', 'Packet loss'],
                correctIndex: 1,
                explanation: 'Only keys adjacent to the changed node move on a consistent hash ring.',
            },
        ],
        keyTakeaways: [
            'Keep API servers stateless so horizontal scaling behind a load balancer is trivial.',
            'Read replicas scale reads; sharding scales writes and total storage.',
            'Cache-aside + sensible TTLs solve most read-heavy bottlenecks.',
            'Consistent hashing prevents full cache/shard invalidation during scaling events.',
        ],
        relatedSlugs: ['system-design-high-traffic', 'dbms-indexing-concurrency-control', 'rest-api-design-principles'],
    },
    {
        slug: 'system-design-high-traffic',
        category: 'System Design',
        subject: 'System Design',
        title: 'Designing High-Traffic Systems',
        level: 'advanced',
        order: 32,
        readMinutes: 12,
        summary:
            'Structured system-design walkthroughs for three classic interview questions: URL Shortener, Rate Limiter, and Real-Time Chat — covering requirements, bottlenecks, and trade-offs.',
        sections: [
            {
                heading: 'Design 1: URL Shortener & Rate Limiter',
                body: 'For a URL shortener: generate unique 7-character Base62 IDs (62⁷ ≈ 3.5 trillion keys) using distributed ID generation or pre-allocated ranges, store mappings in a key-value/NoSQL store, cache hot redirects in Redis, and return HTTP 301/302 (use 302 if you need accurate click analytics). For a Rate Limiter: Token Bucket handles smooth bursts cleanly, while Sliding Window Log/Counter enforces strict per-user quotas using Redis atomic scripts.',
                codeExample:
                    'const ALPHABET = \'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ\';\nfunction encodeBase62(num) {\n  if (num === 0) return ALPHABET[0];\n  let out = \'\';\n  while (num > 0) {\n    out = ALPHABET[num % 62] + out;\n    num = Math.floor(num / 62);\n  }\n  return out;\n}',
                language: 'javascript',
            },
            {
                heading: 'Design 2: Real-Time Chat & Interview Framework',
                body: 'In a chat service, clients hold persistent WebSocket connections to stateless chat gateways mapped in Redis (user → gatewayId). Messages are persisted to a partitioned store keyed by (conversation_id, message_id) and fanned out via pub/sub; offline users receive push notifications. In every system design interview follow a repeatable rhythm: (1) Clarify requirements & scale, (2) Estimate traffic/storage, (3) Sketch high-level APIs & data model, (4) Deep dive into bottlenecks and trade-offs.',
                codeExample:
                    '1. Requirements (functional + non-functional: latency, consistency, availability)\n2. Back-of-envelope math (QPS, peak QPS, storage per year, bandwidth)\n3. High-level diagram (Client → LB → Services → Cache/Queue → DB)\n4. Deep dive (hot partitions, failure handling, retries, observability)',
                language: 'text',
            },
        ],
        interviewQA: [
            {
                question: 'HTTP 301 vs 302 for a URL shortener — which should you use?',
                answer: '301 (Permanent) lets browsers cache the redirect, reducing server load but hiding repeat clicks. 302 (Found/Temporary) hits your server each time, enabling accurate click analytics.',
                frequent: true,
            },
            {
                question: 'Why does a distributed rate limiter store counters in Redis instead of local memory?',
                answer: 'With multiple app servers behind a load balancer, local RAM counters diverge per instance. A shared atomic Redis store enforces a consistent global quota across all nodes.',
                frequent: true,
            },
            {
                question: 'Why use WebSockets instead of short polling for chat?',
                answer: 'Short polling wastes HTTP headers and DB reads on empty responses. WebSockets keep one persistent bidirectional TCP connection open for instant low-overhead delivery.',
                frequent: true,
            },
        ],
        quiz: [
            {
                prompt: 'How many unique 7-character codes can Base62 encoding represent?',
                options: ['~62 million', '~3.5 trillion', '~1 billion', '~100 thousand'],
                correctIndex: 1,
                explanation: '62⁷ ≈ 3,521,614,606,208 (~3.5 trillion) distinct short slugs.',
            },
            {
                prompt: 'Which HTTP redirect code enables accurate server-side click tracking on every visit?',
                options: ['200 OK', '301 Moved Permanently', '302 Found', '404 Not Found'],
                correctIndex: 2,
                explanation: '302 prevents aggressive browser caching so visits still hit the analytics endpoint.',
            },
            {
                prompt: 'Which rate-limiting algorithm naturally permits short bursts while keeping an average rate?',
                options: ['Token Bucket', 'Binary Search', 'Selection Sort', 'Round Robin'],
                correctIndex: 0,
                explanation: 'Bucket capacity absorbs bursts while the steady refill rate caps sustained traffic.',
            },
        ],
        keyTakeaways: [
            'Follow a structured 4-step system design flow: requirements → estimates → high-level → deep dive.',
            'Base62 + caching powers fast URL shorteners; choose 302 when click analytics matter.',
            'Token Bucket + atomic Redis counters deliver reliable distributed rate limiting.',
            'Always call out trade-offs explicitly (consistency vs availability, latency vs cost).',
        ],
        relatedSlugs: ['system-design-scalability-basics', 'computer-networks-tcp-http-dns-tls', 'nodejs-express-backend'],
    },
    {
        slug: 'resume-interviews-hr-prep-guide',
        category: 'Interview & Placement Prep',
        subject: 'Career',
        title: 'Resume, Technical Interviews & HR Prep Guide',
        level: 'beginner',
        order: 33,
        readMinutes: 8,
        summary:
            'A concise placement playbook covering ATS-friendly resume structure, truthful impact-driven bullets, thinking aloud in coding rounds, and answering HR/behavioral questions with STAR.',
        sections: [
            {
                heading: 'ATS-Friendly Resume Principles',
                body: 'Keep your resume to one clean page (for freshers/early-career) using a single-column layout and standard headings: Summary, Education, Skills, Projects, Experience, Certifications. Start bullets with strong action verbs and describe what you built, which technologies you used, and any real measured outcome — never fabricate metrics, degrees, or skills you cannot defend in an interview.',
                codeExample:
                    'Weak:  "Worked on a website using React and Node."\nStrong: "Built a full-stack interview tracker using React, Node.js, and MongoDB with JWT auth and role-based access control."',
                language: 'text',
            },
            {
                heading: 'Coding & Behavioral (STAR) Strategy',
                body: 'In technical rounds, clarify constraints and edge cases before coding, state a brute-force baseline, explain your optimization and Big-O complexity, then dry-run with a small example. For HR and behavioral prompts ("Tell me about a conflict", "A tough bug you fixed"), use STAR: Situation → Task → Action (what YOU specifically did) → Result (what improved or what you learned).',
                codeExample:
                    'S — Situation: Set brief context in 1–2 sentences.\nT — Task: Clarify the specific goal or constraint.\nA — Action: Explain your concrete engineering steps and trade-offs.\nR — Result: Share the real outcome and takeaway.',
                language: 'text',
            },
        ],
        interviewQA: [
            {
                question: 'What if you get stuck on a coding question during a live interview?',
                answer: 'Communicate your thought process aloud, test a small concrete input by hand, revisit unused constraints (e.g., sorted input, small value range), and clearly explain the trade-off of your current approach.',
                frequent: true,
            },
            {
                question: 'Should you put skills on your resume that you only glanced at once?',
                answer: 'No. Every skill and project line is fair game for deep follow-up questions. Listing only technologies you can genuinely discuss builds far stronger interviewer trust.',
                frequent: true,
            },
            {
                question: 'How long should a "Tell me about yourself" answer be?',
                answer: 'Aim for 60–90 seconds: current degree/focus → 1–2 relevant projects or internships → why this role fits your goals.',
                frequent: false,
            },
        ],
        quiz: [
            {
                prompt: 'In the STAR framework, which part should get the most focus?',
                options: ['Situation', 'Task', 'Action', 'Company history'],
                correctIndex: 2,
                explanation: 'Interviewers evaluate your specific decisions, execution, and ownership under Action.',
            },
            {
                prompt: 'Which resume layout is most reliably parsed by Applicant Tracking Systems (ATS)?',
                options: ['Multi-column infographic', 'Single-column with standard headings', 'Image-only PDF', 'Text inside shapes/tables'],
                correctIndex: 1,
                explanation: 'Clean single-column text with standard section headings parses consistently across ATS tools.',
            },
            {
                prompt: 'What should you do right before jumping into code during a live DSA interview?',
                options: ['Stay silent and type fast', 'Clarify constraints, edge cases, and approach', 'Skip complexity analysis', 'Rewrite the prompt verbatim'],
                correctIndex: 1,
                explanation: 'Aligning on assumptions and approach prevents wasted effort and shows strong communication.',
            },
        ],
        keyTakeaways: [
            'Use a clean, single-column ATS-friendly resume with truthful, action-verb bullets.',
            'Clarify constraints, state brute force, optimize, and dry-run in every coding round.',
            'Structure behavioral and HR answers with STAR, focusing heavily on your Actions.',
            'Never list a technology or metric you cannot explain honestly in depth.',
        ],
        relatedSlugs: ['dsa-complexity-patterns', 'arrays-prefix-sums-sliding-window', 'system-design-scalability-basics'],
    },
];

const ensureSeedKnowledgeExpansion = async () => {
    let inserted = 0;
    for (const item of SEED_KNOWLEDGE_EXPANSION) {
        const res = await KnowledgeTopic.updateOne(
            { slug: item.slug },
            { $setOnInsert: item },
            { upsert: true }
        );
        if (res.upsertedCount > 0) inserted += 1;
    }
    const total = await KnowledgeTopic.countDocuments();
    return { seeded: inserted > 0, inserted, count: total };
};

module.exports = { SEED_KNOWLEDGE_EXPANSION, ensureSeedKnowledgeExpansion };
