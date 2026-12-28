const KnowledgeTopic = require('../models/KnowledgeTopic');

/**
 * Original, accurate placement-focused Technical Knowledge Hub content.
 * Covers all 21 subjects across 4 categories.
 */
const SEED_KNOWLEDGE = [
    // ── 1. Programming Languages (5) ─────────────────────────────────────────
    {
        order: 1,
        slug: 'c-programming-fundamentals',
        category: 'Programming Languages',
        subject: 'C',
        title: 'C Programming Fundamentals',
        level: 'beginner',
        readMinutes: 7,
        summary: 'Pointers, manual memory management, structs, and compilation stages essential for systems and campus interviews.',
        sections: [
            {
                heading: 'Pointers & Memory Layout',
                body: 'A pointer stores the memory address of another variable. C programs divide memory into Text (code), Data/BSS (globals/statics), Heap (dynamic via malloc/free), and Stack (local variables and function frames).',
                language: 'c',
                codeExample: `#include <stdio.h>\n#include <stdlib.h>\n\nint main() {\n    int x = 42;\n    int *p = &x;\n    *p = 99;\n    int *arr = (int *)malloc(3 * sizeof(int));\n    arr[0] = x;\n    printf("%d\\n", arr[0]); // 99\n    free(arr);\n    return 0;\n}`,
            },
            {
                heading: 'Compilation Pipeline',
                body: 'Source code passes through four stages: Preprocessing (expands #include/#define), Compilation (produces assembly), Assembling (creates object file), and Linking (combines object files and libraries into an executable).',
            },
        ],
        interviewQA: [
            { question: 'What is the difference between malloc and calloc?', answer: 'malloc allocates uninitialized bytes; calloc takes (count, size) and zero-initializes the allocated block.', frequent: true },
            { question: 'What is a dangling pointer?', answer: 'A pointer that still holds the address of memory that has already been freed or gone out of scope.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which function allocates memory and initializes all bytes to zero?',
                options: ['malloc()', 'calloc()', 'realloc()', 'free()'],
                correctIndex: 1,
                explanation: 'calloc allocates count × size bytes and sets every byte to 0.',
            },
            {
                prompt: 'Where are local variables normally stored in C?',
                options: ['Heap', 'Stack', 'BSS segment', 'Text segment'],
                correctIndex: 1,
                explanation: 'Local non-static variables live in the function frame on the Stack.',
            },
        ],
    },
    {
        order: 2,
        slug: 'cpp-modern-essentials',
        category: 'Programming Languages',
        subject: 'C++',
        title: 'C++ & STL Essentials',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'References, RAII, smart pointers, virtual functions, and STL containers used widely in DSA rounds.',
        sections: [
            {
                heading: 'STL Containers & Complexity',
                body: 'Use vector for dynamic arrays (O(1) amortized push_back), unordered_map for O(1) average lookup, map/set for O(log n) ordered keys, and priority_queue for heaps.',
                language: 'cpp',
                codeExample: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    vector<int> nums = {3, 1, 4, 1, 5};\n    unordered_map<int, int> freq;\n    for (int x : nums) freq[x]++;\n    cout << freq[1] << "\\n"; // 2\n}`,
            },
            {
                heading: 'Virtual Functions & Vtable',
                body: 'Marking a base-class method virtual enables runtime polymorphism. The compiler builds a vtable per polymorphic class so base pointers dispatch to the derived override at runtime.',
            },
        ],
        interviewQA: [
            { question: 'Difference between pointer and reference in C++?', answer: 'A reference must be initialized, cannot be null, and cannot be reseated to refer to another object; a pointer can.', frequent: true },
            { question: 'What is RAII?', answer: 'Resource Acquisition Is Initialization ties resource lifetime (memory, locks, files) to object scope so destructors clean them up automatically.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'What is the average lookup time complexity of std::unordered_map?',
                options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
                correctIndex: 0,
                explanation: 'Hash-table based unordered_map provides O(1) average lookup.',
            },
            {
                prompt: 'Which keyword enables runtime polymorphism in C++?',
                options: ['static', 'inline', 'virtual', 'const'],
                correctIndex: 2,
                explanation: 'virtual enables dynamic dispatch via the vtable.',
            },
        ],
    },
    {
        order: 3,
        slug: 'java-core-jvm',
        category: 'Programming Languages',
        subject: 'Java',
        title: 'Java Core & JVM Internals',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'JVM architecture, garbage collection, String immutability, equals/hashCode, and Collections Framework.',
        sections: [
            {
                heading: 'String Immutability & Collections',
                body: 'Strings in Java are immutable and cached in the String Pool for thread safety, security, and hash caching. For heavy mutations inside loops, prefer StringBuilder.',
                language: 'java',
                codeExample: `import java.util.*;\n\npublic class Demo {\n    public static void main(String[] args) {\n        Map<String, Integer> map = new HashMap<>();\n        map.put("DSA", 1);\n        map.put("OS", 2);\n        System.out.println(map.getOrDefault("CN", 0));\n    }\n}`,
            },
            {
                heading: 'equals() and hashCode() Contract',
                body: 'If two objects are equal according to equals(), they must return the same hashCode(). Violating this breaks HashMap and HashSet lookups.',
            },
        ],
        interviewQA: [
            { question: 'Difference between JDK, JRE, and JVM?', answer: 'JVM executes bytecode. JRE bundles JVM + core libraries. JDK includes JRE + compiler/developer tools.', frequent: true },
            { question: 'Why is String immutable in Java?', answer: 'Enables String Pool reuse, guarantees thread safety, prevents tampering in URLs/classloaders, and allows caching hash codes.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which class should you use for frequent non-thread-safe string concatenation?',
                options: ['String', 'StringBuilder', 'Character', 'Object'],
                correctIndex: 1,
                explanation: 'StringBuilder mutates an internal char/byte buffer without creating new String objects.',
            },
            {
                prompt: 'If a.equals(b) is true, what must be true about hashCode()?',
                options: ['They must differ', 'They must be equal', 'They must be prime', 'No requirement'],
                correctIndex: 1,
                explanation: 'Equal objects must produce identical hash codes for hash-based collections to work.',
            },
        ],
    },
    {
        order: 4,
        slug: 'python-interview-essentials',
        category: 'Programming Languages',
        subject: 'Python',
        title: 'Python Essentials',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Data structures, list comprehensions, decorators, generators, and mutability traps frequently asked in interviews.',
        sections: [
            {
                heading: 'Comprehensions & Generators',
                body: 'List comprehensions build lists concisely in memory, while generator expressions yield items lazily one at a time, ideal for large streams.',
                language: 'python',
                codeExample: `squares = [x * x for x in range(5)]  # [0, 1, 4, 9, 16]\n\ndef countdown(n):\n    while n > 0:\n        yield n\n        n -= 1`,
            },
            {
                heading: 'Mutability & Default Arguments',
                body: 'Never use mutable defaults like def f(items=[]): because the default list is created once at function definition time and shared across calls. Use None instead.',
            },
        ],
        interviewQA: [
            { question: 'What is the difference between a list and a tuple?', answer: 'Lists are mutable and slightly heavier; tuples are immutable and hashable (when containing hashable elements).', frequent: true },
            { question: 'What is the GIL in CPython?', answer: 'The Global Interpreter Lock allows only one thread to execute Python bytecode at a time; use multiprocessing for CPU-bound parallelism.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which Python keyword turns a function into a lazy generator?',
                options: ['return', 'yield', 'async', 'pass'],
                correctIndex: 1,
                explanation: 'yield suspends function state and produces values lazily.',
            },
            {
                prompt: 'Which built-in sequence type is immutable?',
                options: ['list', 'dict', 'set', 'tuple'],
                correctIndex: 3,
                explanation: 'Tuples cannot be modified after creation.',
            },
        ],
    },
    {
        order: 5,
        slug: 'javascript-core-async',
        category: 'Programming Languages',
        subject: 'JavaScript',
        title: 'JavaScript Core & Event Loop',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'Closures, hoisting, prototypes, promises, async/await, and how the event loop schedules microtasks vs macrotasks.',
        sections: [
            {
                heading: 'Closures & Scope',
                body: 'A closure is a function bundled together with references to its lexical environment, letting inner functions remember outer variables even after the outer function returns.',
                language: 'javascript',
                codeExample: `function createCounter() {\n  let count = 0;\n  return () => ++count;\n}\nconst next = createCounter();\nconsole.log(next(), next()); // 1 2`,
            },
            {
                heading: 'Event Loop Order',
                body: 'Synchronous call stack runs first, then the microtask queue (Promise callbacks, queueMicrotask), and finally the macrotask queue (setTimeout, I/O callbacks).',
            },
        ],
        interviewQA: [
            { question: 'Difference between == and ===?', answer: '== performs type coercion before comparing; === checks both value and type strictly.', frequent: true },
            { question: 'What runs first: setTimeout(..., 0) or Promise.resolve().then(...)?', answer: 'The Promise callback runs first because microtasks drain before the next macrotask.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which queue has higher priority after the call stack empties?',
                options: ['Macrotask queue', 'Microtask queue', 'Render queue', 'Network queue'],
                correctIndex: 1,
                explanation: 'Promise microtasks always drain before macrotasks like setTimeout.',
            },
            {
                prompt: 'What does === compare in JavaScript?',
                options: ['Value only', 'Type only', 'Value and type', 'Memory address only'],
                correctIndex: 2,
                explanation: 'Strict equality checks both value and type without coercion.',
            },
        ],
    },

    // ── 2. Core Computer Science (7) ─────────────────────────────────────────
    {
        order: 6,
        slug: 'dsa-complexity-patterns',
        category: 'Core Computer Science',
        subject: 'DSA',
        title: 'Data Structures & Algorithms',
        level: 'intermediate',
        readMinutes: 9,
        summary: 'Big-O analysis and high-frequency problem-solving patterns: hashing, two pointers, sliding window, and DP.',
        sections: [
            {
                heading: 'Core Pattern Selection',
                body: 'Use hash maps for frequency/complement lookups, two pointers on sorted arrays, sliding window for contiguous subarrays/substrings, BFS for shortest unweighted paths, and DP for overlapping subproblems.',
                language: 'python',
                codeExample: `def max_subarray(nums):\n    cur = best = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best`,
            },
        ],
        interviewQA: [
            { question: 'When do you use BFS vs DFS?', answer: 'BFS finds shortest paths in unweighted graphs and level-order traversal. DFS is ideal for cycle detection, topological sort, and exploring full paths.', frequent: true },
            { question: 'What defines a Dynamic Programming problem?', answer: 'Optimal substructure and overlapping subproblems.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'What is the worst-case time complexity of binary search on a sorted array?',
                options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
                correctIndex: 1,
                explanation: 'Each step halves the remaining search space.',
            },
            {
                prompt: 'Which traversal finds the shortest path in an unweighted graph?',
                options: ['DFS', 'BFS', 'Inorder', 'Postorder'],
                correctIndex: 1,
                explanation: 'BFS visits nodes level by level in non-decreasing edge distance.',
            },
        ],
    },
    {
        order: 7,
        slug: 'dbms-acid-normalization',
        category: 'Core Computer Science',
        subject: 'DBMS',
        title: 'DBMS, ACID & Normalization',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'Relational keys, normal forms (1NF–BCNF), ACID properties, transactions, and indexing concepts.',
        sections: [
            {
                heading: 'ACID Properties',
                body: 'Atomicity (all or nothing), Consistency (preserves DB invariants), Isolation (concurrent transactions do not corrupt each other), Durability (committed writes survive crashes).',
            },
            {
                heading: 'Normal Forms',
                body: '1NF removes repeating groups (atomic values). 2NF removes partial dependencies on composite keys. 3NF removes transitive dependencies. BCNF ensures every determinant is a candidate key.',
                language: 'sql',
                codeExample: `CREATE INDEX idx_orders_user ON orders(user_id, created_at DESC);`,
            },
        ],
        interviewQA: [
            { question: 'Difference between clustered and non-clustered index?', answer: 'Clustered index determines physical row storage order (one per table). Non-clustered stores pointers to rows separately (many per table).', frequent: true },
            { question: 'What does 3NF eliminate?', answer: 'Transitive dependencies where a non-key attribute depends on another non-key attribute.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which ACID property guarantees committed changes persist after a power failure?',
                options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
                correctIndex: 3,
                explanation: 'Durability ensures committed transactions survive crashes.',
            },
            {
                prompt: 'Which normal form eliminates transitive dependencies?',
                options: ['1NF', '2NF', '3NF', 'UNF'],
                correctIndex: 2,
                explanation: '3NF removes transitive dependencies of non-prime attributes.',
            },
        ],
    },
    {
        order: 8,
        slug: 'sql-queries-joins',
        category: 'Core Computer Science',
        subject: 'SQL',
        title: 'SQL Queries, Joins & Window Functions',
        level: 'beginner',
        readMinutes: 7,
        summary: 'Essential SELECT queries, JOIN types, GROUP BY vs HAVING, subqueries, and window functions.',
        sections: [
            {
                heading: 'Joins & Aggregations',
                body: 'Use WHERE to filter rows before grouping and HAVING to filter aggregated groups. INNER JOIN returns matching rows; LEFT JOIN keeps all left-table rows.',
                language: 'sql',
                codeExample: `SELECT dept, AVG(salary) AS avg_sal\nFROM employees\nWHERE active = 1\nGROUP BY dept\nHAVING AVG(salary) > 50000\nORDER BY avg_sal DESC;`,
            },
        ],
        interviewQA: [
            { question: 'Difference between DELETE, TRUNCATE, and DROP?', answer: 'DELETE removes selected rows (logged, rollbackable). TRUNCATE removes all rows quickly preserving schema. DROP removes the table itself.', frequent: true },
            { question: 'WHERE vs HAVING?', answer: 'WHERE filters individual rows before GROUP BY; HAVING filters grouped rows after aggregation.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which clause filters groups created by GROUP BY?',
                options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
                correctIndex: 1,
                explanation: 'HAVING filters aggregated groups after GROUP BY executes.',
            },
            {
                prompt: 'Which join returns all rows from the left table and matching rows from the right?',
                options: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'],
                correctIndex: 1,
                explanation: 'LEFT JOIN preserves all rows from the left table.',
            },
        ],
    },
    {
        order: 9,
        slug: 'operating-systems-core',
        category: 'Core Computer Science',
        subject: 'OS',
        title: 'Operating Systems Core',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'Processes vs threads, CPU scheduling, deadlocks, synchronization primitives, and virtual memory paging.',
        sections: [
            {
                heading: 'Four Coffman Conditions for Deadlock',
                body: 'A deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait simultaneously. Breaking any single condition prevents deadlock.',
            },
            {
                heading: 'Virtual Memory & Paging',
                body: 'Paging divides virtual memory into fixed-size pages mapped to physical frames via a page table (cached in the TLB). Missing pages trigger page faults.',
            },
        ],
        interviewQA: [
            { question: 'Process vs Thread?', answer: 'Processes have isolated address spaces; threads share code, heap, and open files within a process while keeping separate stacks and registers.', frequent: true },
            { question: 'What is thrashing?', answer: 'Excessive paging where the OS spends more time swapping pages between RAM and disk than executing actual work.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which hardware cache accelerates virtual-to-physical address translation?',
                options: ['TLB', 'ALU', 'ROM', 'DMA'],
                correctIndex: 0,
                explanation: 'The Translation Lookaside Buffer (TLB) caches recent page table entries.',
            },
            {
                prompt: 'Which resource is NOT shared between threads of the same process?',
                options: ['Heap', 'Open files', 'Stack', 'Code segment'],
                correctIndex: 2,
                explanation: 'Each thread maintains its own call stack and registers.',
            },
        ],
    },
    {
        order: 10,
        slug: 'computer-networks-fundamentals',
        category: 'Core Computer Science',
        subject: 'CN',
        title: 'Computer Networks',
        level: 'intermediate',
        readMinutes: 7,
        summary: 'OSI vs TCP/IP layers, TCP 3-way handshake, HTTP/HTTPS, TLS basics, DNS resolution, and subnetting.',
        sections: [
            {
                heading: 'TCP vs UDP',
                body: 'TCP is connection-oriented, reliable, and ordered (uses a 3-way handshake: SYN, SYN-ACK, ACK). UDP is connectionless and lightweight, preferred for streaming and DNS.',
            },
            {
                heading: 'What Happens When You Open a URL',
                body: 'Browser checks DNS cache → resolves IP via DNS → performs TCP handshake → establishes TLS (for HTTPS) → sends HTTP request → renders server response.',
            },
        ],
        interviewQA: [
            { question: 'Difference between HTTP and HTTPS?', answer: 'HTTPS runs HTTP over TLS/SSL, encrypting traffic in transit and authenticating the server via certificates.', frequent: true },
            { question: 'Why is TCP reliable?', answer: 'Uses sequence numbers, acknowledgments, checksums, flow control, congestion control, and retransmissions.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'What is the correct sequence of the TCP 3-way handshake?',
                options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'SYN → ACK → FIN', 'GET → 200 → ACK'],
                correctIndex: 1,
                explanation: 'Client sends SYN, server replies SYN-ACK, client confirms ACK.',
            },
            {
                prompt: 'Which protocol translates domain names to IP addresses?',
                options: ['FTP', 'SMTP', 'DNS', 'ARP'],
                correctIndex: 2,
                explanation: 'Domain Name System (DNS) resolves hostnames to IP addresses.',
            },
        ],
    },
    {
        order: 11,
        slug: 'oop-solid-principles',
        category: 'Core Computer Science',
        subject: 'OOP',
        title: 'Object-Oriented Programming & SOLID',
        level: 'beginner',
        readMinutes: 7,
        summary: 'Encapsulation, abstraction, inheritance, polymorphism, and the five SOLID design principles.',
        sections: [
            {
                heading: 'Four Pillars of OOP',
                body: 'Encapsulation bundles data and methods while hiding internal state. Abstraction exposes only essential interfaces. Inheritance reuses behavior. Polymorphism enables a single interface for multiple types.',
                language: 'java',
                codeExample: `interface PaymentMethod {\n    void pay(double amount);\n}\nclass UpiPayment implements PaymentMethod {\n    public void pay(double amount) { System.out.println("Paid via UPI: " + amount); }\n}`,
            },
        ],
        interviewQA: [
            { question: 'Compile-time vs Runtime polymorphism?', answer: 'Method overloading is resolved at compile time; method overriding via inheritance/interfaces is resolved at runtime.', frequent: true },
            { question: 'What does Single Responsibility Principle mean?', answer: 'A class or module should have only one reason to change.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which OOP concept is demonstrated by method overloading?',
                options: ['Runtime polymorphism', 'Compile-time polymorphism', 'Encapsulation', 'Multiple inheritance'],
                correctIndex: 1,
                explanation: 'Overloaded methods are selected by signature during compilation.',
            },
            {
                prompt: 'What does the "D" in SOLID stand for?',
                options: ['Data Abstraction', 'Dependency Inversion', 'Dynamic Dispatch', 'Delegation'],
                correctIndex: 1,
                explanation: 'Depend on abstractions rather than concrete implementations.',
            },
        ],
    },
    {
        order: 12,
        slug: 'software-engineering-sdlc',
        category: 'Core Computer Science',
        subject: 'SE',
        title: 'Software Engineering & SDLC',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Agile/Scrum, SDLC models, testing pyramid, Git workflows, and CI/CD fundamentals.',
        sections: [
            {
                heading: 'Testing Pyramid & SDLC',
                body: 'A healthy suite has many fast unit tests at the base, moderate integration tests in the middle, and focused end-to-end tests at the top. Iterative Agile sprints prioritize continuous feedback and working releases.',
            },
        ],
        interviewQA: [
            { question: 'Difference between verification and validation?', answer: 'Verification checks "Are we building the product right?" (reviews/tests vs specs). Validation checks "Are we building the right product?" (meets user needs).', frequent: true },
            { question: 'What is regression testing?', answer: 'Re-running existing tests after changes to confirm previously working behavior has not broken.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which test layer should be fastest and most numerous?',
                options: ['End-to-end tests', 'Manual QA', 'Unit tests', 'Load tests'],
                correctIndex: 2,
                explanation: 'Unit tests isolate small functions and run in milliseconds.',
            },
            {
                prompt: 'What is the goal of regression testing?',
                options: ['Design UI', 'Ensure changes did not break existing features', 'Deploy containers', 'Write specs'],
                correctIndex: 1,
                explanation: 'Regression testing catches unintended breakage.',
            },
        ],
    },

    // ── 3. Web Development (5) ───────────────────────────────────────────────
    {
        order: 13,
        slug: 'html-semantic-accessibility',
        category: 'Web Development',
        subject: 'HTML',
        title: 'Semantic HTML & Accessibility',
        level: 'beginner',
        readMinutes: 5,
        summary: 'Semantic landmarks, form labeling, SEO metadata, and practical ARIA accessibility basics.',
        sections: [
            {
                heading: 'Semantic Landmarks',
                body: 'Prefer header, nav, main, section, article, aside, and footer over generic div soup. Semantic markup improves keyboard navigation, screen reader announcements, and SEO.',
                language: 'html',
                codeExample: `<main>\n  <article>\n    <h1>NexHire Guide</h1>\n    <p>Accessible semantic markup.</p>\n  </article>\n</main>`,
            },
        ],
        interviewQA: [
            { question: 'Why use semantic HTML tags?', answer: 'Better accessibility for assistive tech, clearer code readability, and stronger search engine indexing.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which HTML element wraps the dominant unique content of a page?',
                options: ['<div>', '<main>', '<span>', '<meta>'],
                correctIndex: 1,
                explanation: '<main> denotes the primary content landmark.',
            },
            {
                prompt: 'Which attribute provides text alternative for an image?',
                options: ['title', 'alt', 'href', 'src'],
                correctIndex: 1,
                explanation: 'alt describes images for screen readers and broken-image fallback.',
            },
        ],
    },
    {
        order: 14,
        slug: 'css-flexbox-grid-layout',
        category: 'Web Development',
        subject: 'CSS',
        title: 'Modern CSS: Flexbox & Grid',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Box model, specificity, Flexbox (1D), CSS Grid (2D), responsive units, and stacking contexts.',
        sections: [
            {
                heading: 'Flexbox vs Grid',
                body: 'Use Flexbox for single-axis alignment (navbars, button rows) and CSS Grid for two-dimensional page/card layouts.',
                language: 'css',
                codeExample: `.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  gap: 1rem;\n}`,
            },
        ],
        interviewQA: [
            { question: 'What is the CSS Box Model?', answer: 'Content → Padding → Border → Margin. box-sizing: border-box includes padding and border inside declared width/height.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which layout system is best suited for two-dimensional rows AND columns?',
                options: ['Flexbox', 'CSS Grid', 'float', 'inline-block'],
                correctIndex: 1,
                explanation: 'CSS Grid natively controls both rows and columns.',
            },
            {
                prompt: 'Which property makes width include padding and border?',
                options: ['display: block', 'box-sizing: border-box', 'overflow: hidden', 'position: relative'],
                correctIndex: 1,
                explanation: 'border-box includes padding and border in element sizing.',
            },
        ],
    },
    {
        order: 15,
        slug: 'react-hooks-rendering',
        category: 'Web Development',
        subject: 'React',
        title: 'React Hooks & Rendering',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'Component state, useEffect dependencies, memoization, keys, lifting state, and reconciliation.',
        sections: [
            {
                heading: 'State & Effect Best Practices',
                body: 'Keep state minimal and derive computed values during render. Always include reactive dependencies in useEffect and return cleanup functions for timers or subscriptions.',
                language: 'javascript',
                codeExample: `import { useState, useEffect } from 'react';\n\nfunction Timer() {\n  const [s, setS] = useState(0);\n  useEffect(() => {\n    const id = setInterval(() => setS((v) => v + 1), 1000);\n    return () => clearInterval(id);\n  }, []);\n  return <span>{s}s</span>;\n}`,
            },
        ],
        interviewQA: [
            { question: 'Why should list items have stable keys?', answer: 'Keys let React match elements across renders, preventing unnecessary remounts and state bugs.', frequent: true },
            { question: 'useMemo vs useCallback?', answer: 'useMemo caches a computed value; useCallback caches a function reference.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which hook caches a function reference between renders?',
                options: ['useState', 'useRef', 'useCallback', 'useEffect'],
                correctIndex: 2,
                explanation: 'useCallback memoizes a callback function.',
            },
            {
                prompt: 'Why should you avoid array index as a React key in dynamic lists?',
                options: ['Syntax error', 'Slow CSS', 'Breaks state/identity when reordered', 'Disables hooks'],
                correctIndex: 2,
                explanation: 'Reordering changes indices and mixes up component state.',
            },
        ],
    },
    {
        order: 16,
        slug: 'nodejs-express-backend',
        category: 'Web Development',
        subject: 'Node.js',
        title: 'Node.js & Express Architecture',
        level: 'intermediate',
        readMinutes: 7,
        summary: 'Non-blocking I/O, middleware pipeline, error handling, streams, and production security practices.',
        sections: [
            {
                heading: 'Middleware Pipeline',
                body: 'Express executes middleware in registration order: security headers (helmet) → CORS → body parser → rate limit → auth → validation → controller → centralized error handler.',
                language: 'javascript',
                codeExample: `app.use('/api', rateLimit);\napp.get('/api/health', (req, res) => res.json({ ok: true }));\napp.use((err, req, res, next) => {\n  res.status(500).json({ message: 'Internal error' });\n});`,
            },
        ],
        interviewQA: [
            { question: 'How does Node.js handle concurrency on a single thread?', answer: 'Non-blocking asynchronous I/O powered by libuv and the event loop delegates heavy I/O to the OS/thread pool.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'How many parameters define an Express error-handling middleware?',
                options: ['2', '3', '4', '5'],
                correctIndex: 2,
                explanation: 'Error middleware has signature (err, req, res, next).',
            },
            {
                prompt: 'Which library provides asynchronous I/O and the thread pool in Node.js?',
                options: ['V8', 'libuv', 'Webpack', 'Babel'],
                correctIndex: 1,
                explanation: 'libuv implements Node’s event loop and async I/O.',
            },
        ],
    },
    {
        order: 17,
        slug: 'rest-api-design-principles',
        category: 'Web Development',
        subject: 'REST APIs',
        title: 'REST API Design & HTTP Semantics',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Resource modeling, idempotency, HTTP methods, status codes, pagination, and versioning.',
        sections: [
            {
                heading: 'HTTP Methods & Status Codes',
                body: 'Use GET (read, safe & idempotent), POST (create), PUT (replace, idempotent), PATCH (partial update), DELETE (remove, idempotent). Return accurate codes: 200, 201, 400, 401, 403, 404, 409, 429, 500.',
            },
        ],
        interviewQA: [
            { question: 'Difference between 401 Unauthorized and 403 Forbidden?', answer: '401 means authentication is missing/invalid; 403 means authenticated user lacks permission for the resource.', frequent: true },
            { question: 'What is idempotency?', answer: 'Making the same request multiple times produces the same server state (e.g. GET, PUT, DELETE).', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which HTTP status code means authenticated but lacking permission?',
                options: ['400', '401', '403', '404'],
                correctIndex: 2,
                explanation: '403 Forbidden denies access despite valid authentication.',
            },
            {
                prompt: 'Which status code is standard for creating a new resource?',
                options: ['200', '201', '204', '304'],
                correctIndex: 1,
                explanation: '201 Created confirms successful resource creation.',
            },
        ],
    },

    // ── 4. Data Science & AI (4) ─────────────────────────────────────────────
    {
        order: 18,
        slug: 'machine-learning-foundations',
        category: 'Data Science & AI',
        subject: 'Machine Learning',
        title: 'Machine Learning Foundations',
        level: 'intermediate',
        readMinutes: 8,
        summary: 'Supervised vs unsupervised learning, bias-variance tradeoff, regularization, and evaluation metrics.',
        sections: [
            {
                heading: 'Bias-Variance & Metrics',
                body: 'High bias leads to underfitting; high variance leads to overfitting. Use precision/recall/F1 for imbalanced classification instead of relying on accuracy alone.',
                language: 'python',
                codeExample: `# F1-score harmonizes precision and recall\ndef f1(precision, recall):\n    return 2 * (precision * recall) / (precision + recall)`,
            },
        ],
        interviewQA: [
            { question: 'L1 (Lasso) vs L2 (Ridge) regularization?', answer: 'L1 adds |w| penalty and drives some weights to zero (feature selection); L2 adds w² penalty and shrinks weights smoothly.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which metric is best for highly imbalanced classification?',
                options: ['Accuracy', 'F1-score', 'R²', 'MAE'],
                correctIndex: 1,
                explanation: 'F1 balances precision and recall without being skewed by majority class.',
            },
            {
                prompt: 'A model performing great on training data but poorly on test data shows:',
                options: ['Underfitting', 'Overfitting', 'High bias', 'Data scaling'],
                correctIndex: 1,
                explanation: 'Overfitting memorizes training noise and generalizes poorly.',
            },
        ],
    },
    {
        order: 19,
        slug: 'artificial-intelligence-overview',
        category: 'Data Science & AI',
        subject: 'Artificial Intelligence',
        title: 'Artificial Intelligence Essentials',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Search algorithms (BFS, A*), heuristics, adversarial search, knowledge representation, and modern LLM agents.',
        sections: [
            {
                heading: 'Informed Search (A*)',
                body: 'A* minimizes f(n) = g(n) + h(n), combining actual path cost g(n) and an admissible heuristic estimate h(n) to reach the goal optimally.',
            },
        ],
        interviewQA: [
            { question: 'What makes a heuristic admissible?', answer: 'It never overestimates the true minimum cost to reach the goal.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'In A* search, f(n) equals:',
                options: ['g(n) - h(n)', 'g(n) + h(n)', 'g(n) * h(n)', 'h(n) / g(n)'],
                correctIndex: 1,
                explanation: 'A* ranks states by cost-so-far plus estimated remaining cost.',
            },
            {
                prompt: 'Which optimization reduces nodes explored in minimax game trees?',
                options: ['Normalization', 'Alpha-beta pruning', 'Backpropagation', 'Tokenization'],
                correctIndex: 1,
                explanation: 'Alpha-beta pruning skips branches that cannot affect the final decision.',
            },
        ],
    },
    {
        order: 20,
        slug: 'deep-learning-neural-nets',
        category: 'Data Science & AI',
        subject: 'Deep Learning',
        title: 'Deep Learning & Neural Networks',
        level: 'advanced',
        readMinutes: 8,
        summary: 'Perceptrons, activations (ReLU/Sigmoid/Softmax), backpropagation, CNNs, RNNs, and Transformer attention.',
        sections: [
            {
                heading: 'Activations & Backpropagation',
                body: 'Non-linear activations let neural networks approximate complex functions. Backpropagation applies the chain rule to compute gradients of the loss with respect to every weight.',
            },
        ],
        interviewQA: [
            { question: 'Why is ReLU preferred over Sigmoid in hidden layers?', answer: 'ReLU reduces vanishing gradients for positive inputs and is computationally cheap.', frequent: true },
            { question: 'What problem does self-attention solve in Transformers?', answer: 'Captures long-range token dependencies in parallel without sequential recurrence bottlenecks.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which activation converts raw logits into a probability distribution summing to 1?',
                options: ['ReLU', 'Softmax', 'Tanh', 'Step'],
                correctIndex: 1,
                explanation: 'Softmax normalizes exponentials of logits into probabilities.',
            },
            {
                prompt: 'Which technique randomly disables neurons during training to reduce overfitting?',
                options: ['Dropout', 'Pooling', 'Padding', 'Tokenization'],
                correctIndex: 0,
                explanation: 'Dropout prevents co-adaptation of neurons.',
            },
        ],
    },
    {
        order: 21,
        slug: 'data-analytics-pipeline',
        category: 'Data Science & AI',
        subject: 'Data Analytics',
        title: 'Data Analytics & Visualization',
        level: 'beginner',
        readMinutes: 6,
        summary: 'Data cleaning, exploratory data analysis (EDA), descriptive statistics, outlier detection, and chart selection.',
        sections: [
            {
                heading: 'Choosing the Right Chart',
                body: 'Use line charts for trends over time, bar charts for category comparisons, histograms for distributions, and scatter plots for correlations between two numeric variables.',
            },
        ],
        interviewQA: [
            { question: 'Mean vs Median with outliers?', answer: 'Mean is pulled strongly by extreme outliers; median is robust and represents the middle value accurately.', frequent: true },
        ],
        quiz: [
            {
                prompt: 'Which measure of central tendency is most resistant to outliers?',
                options: ['Mean', 'Median', 'Range', 'Variance'],
                correctIndex: 1,
                explanation: 'The median depends only on the middle position.',
            },
            {
                prompt: 'Which chart best visualizes correlation between two continuous variables?',
                options: ['Pie chart', 'Scatter plot', 'Stacked bar', 'Donut chart'],
                correctIndex: 1,
                explanation: 'Scatter plots plot pairs of continuous values cleanly.',
            },
        ],
    },
];

const { ensureSeedKnowledgeExpansion } = require('./seedKnowledgeExpansion');

const ensureSeedKnowledge = async () => {
    let inserted = 0;
    for (const item of SEED_KNOWLEDGE) {
        const res = await KnowledgeTopic.updateOne(
            { slug: item.slug },
            { $setOnInsert: item },
            { upsert: true }
        );
        if (res.upsertedCount > 0) inserted += 1;
    }

    const expansion = await ensureSeedKnowledgeExpansion();
    const total = await KnowledgeTopic.countDocuments();
    const totalInserted = inserted + (expansion.inserted || 0);
    return { seeded: totalInserted > 0, inserted: totalInserted, count: total };
};

module.exports = { SEED_KNOWLEDGE, ensureSeedKnowledge };
