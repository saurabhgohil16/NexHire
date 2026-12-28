/**
 * Secure Sandboxed Code Execution Service powered by OnlineCompiler.io.
 *
 * Verified live API contract:
 * - Endpoint: POST https://api.onlinecompiler.io/api/run-code-sync/
 * - Auth header: Authorization: <ONLINECOMPILER_API_KEY>
 * - Body: { compiler, code, input }
 * - Response: { output, error, status, exit_code, signal, truncated, time, memory, total, ... }
 *
 * RELIABILITY:
 * - Controlled FIFO concurrency queue (ONLINECOMPILER_MAX_CONCURRENCY, default 2)
 * - Exponential backoff retries ONLY on HTTP 429 and transient 5xx (never on compile/runtime/WA)
 * - Honors Retry-After header (seconds or HTTP-date), capped safely
 * - Configurable timeout (ONLINECOMPILER_REQUEST_TIMEOUT, default 15000ms)
 *
 * SECURITY:
 * - Never executes user code on the Express host.
 * - Reads API key strictly from process.env.ONLINECOMPILER_API_KEY.
 * - Never exposes, logs, or returns provider API keys or raw upstream traces.
 */

const ONLINECOMPILER_URL = 'https://api.onlinecompiler.io/api/run-code-sync/';

// Verified against GET https://api.onlinecompiler.io/api/compilers/
const ONLINECOMPILER_COMPILERS = Object.freeze({
    python: 'python-3.14',
    cpp: 'g++-15-cpp20',
    java: 'openjdk-25',
});

const MAX_ERROR_LEN = 2000;
const MAX_OUTPUT_LEN = 16000;
const MAX_RETRY_AFTER_MS = 15000;

const parsePositiveInt = (raw, fallback, min = 1, max = 120000) => {
    const n = parseInt(String(raw ?? ''), 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
};

const getConfig = () => ({
    maxConcurrency: parsePositiveInt(process.env.ONLINECOMPILER_MAX_CONCURRENCY, 2, 1, 20),
    maxRetries: parsePositiveInt(process.env.ONLINECOMPILER_MAX_RETRIES, 3, 0, 8),
    retryBaseDelayMs: parsePositiveInt(process.env.ONLINECOMPILER_RETRY_BASE_DELAY, 600, 50, 10000),
    requestTimeoutMs: parsePositiveInt(process.env.ONLINECOMPILER_REQUEST_TIMEOUT, 15000, 1000, 60000),
});

let fetchImpl = (...args) => fetch(...args);

// Controlled FIFO concurrency queue
let activeRequests = 0;
const waitQueue = [];

const pumpQueue = () => {
    const { maxConcurrency } = getConfig();
    while (activeRequests < maxConcurrency && waitQueue.length > 0) {
        const job = waitQueue.shift();
        activeRequests += 1;
        Promise.resolve()
            .then(job.task)
            .then(job.resolve, job.reject)
            .finally(() => {
                activeRequests -= 1;
                pumpQueue();
            });
    }
};

const enqueueRequest = (task) =>
    new Promise((resolve, reject) => {
        waitQueue.push({ task, resolve, reject });
        pumpQueue();
    });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const parseRetryAfterMs = (headerVal) => {
    if (!headerVal) return null;
    const trimmed = String(headerVal).trim();
    const asSeconds = Number(trimmed);
    if (Number.isFinite(asSeconds) && asSeconds >= 0) {
        return Math.min(MAX_RETRY_AFTER_MS, Math.round(asSeconds * 1000));
    }
    const asDate = Date.parse(trimmed);
    if (Number.isFinite(asDate)) {
        return Math.min(MAX_RETRY_AFTER_MS, Math.max(0, asDate - Date.now()));
    }
    return null;
};

const isConfigured = () =>
    Boolean(String(process.env.ONLINECOMPILER_API_KEY || '').trim());

const normalizeOutput = (str) =>
    String(str || '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((line) => line.trimEnd())
        .join('\n')
        .trim();

const classifyOutcome = (data, expectedOutput) => {
    const rawStatus = String(data?.status || '').toLowerCase();
    const errorText = String(data?.error || '').slice(0, MAX_ERROR_LEN);
    const lowerErr = errorText.toLowerCase();
    const stdout = String(data?.output || '').slice(0, MAX_OUTPUT_LEN);
    const exitCode = data?.exit_code;

    if (
        rawStatus.includes('timeout') ||
        rawStatus.includes('tle') ||
        data?.signal === 'SIGKILL' ||
        lowerErr.includes('time limit') ||
        lowerErr.includes('timed out')
    ) {
        return { status: 'time_limit_exceeded', stdout, errorOutput: errorText || 'Time limit exceeded.' };
    }

    if (
        rawStatus.includes('compile') ||
        lowerErr.includes('syntaxerror') ||
        lowerErr.includes('indentationerror') ||
        lowerErr.includes('compilation failed') ||
        (lowerErr.includes('error:') &&
            (lowerErr.includes('code.cc:') || lowerErr.includes('.cpp:') || lowerErr.includes('.java:')))
    ) {
        return { status: 'compilation_error', stdout, errorOutput: errorText || 'Compilation failed.' };
    }

    if (rawStatus !== 'success' || (exitCode !== null && exitCode !== undefined && exitCode !== 0)) {
        return {
            status: 'runtime_error',
            stdout,
            errorOutput: errorText || `Program exited with code ${exitCode ?? 'unknown'}.`,
        };
    }

    const actualNorm = normalizeOutput(stdout);
    const expectedNorm = normalizeOutput(expectedOutput);
    if (actualNorm !== expectedNorm) {
        return { status: 'wrong_answer', stdout, errorOutput: '' };
    }

    return { status: 'accepted', stdout, errorOutput: '' };
};

const runSingleTestCase = async (language, sourceCode, stdin, expectedOutput) => {
    const apiKey = String(process.env.ONLINECOMPILER_API_KEY || '').trim();
    const compiler = ONLINECOMPILER_COMPILERS[language];

    if (!compiler) {
        throw new Error(`Unsupported language: ${language}`);
    }

    const { maxRetries, retryBaseDelayMs, requestTimeoutMs } = getConfig();

    const executeOnce = async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
        try {
            return await fetchImpl(ONLINECOMPILER_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: apiKey,
                },
                signal: controller.signal,
                body: JSON.stringify({
                    compiler,
                    code: sourceCode,
                    input: String(stdin ?? ''),
                }),
            });
        } finally {
            clearTimeout(timer);
        }
    };

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        let res;
        try {
            res = await enqueueRequest(executeOnce);
        } catch (err) {
            if (err.name === 'AbortError') {
                return {
                    status: 'time_limit_exceeded',
                    passed: false,
                    stdout: '',
                    expectedOutput,
                    errorOutput: 'Execution request timed out.',
                    executionTimeMs: null,
                    memoryKb: null,
                };
            }
            if (attempt < maxRetries) {
                const backoff = retryBaseDelayMs * Math.pow(2, attempt);
                await sleep(backoff);
                continue;
            }
            const outErr = new Error('Code execution service is temporarily unavailable.');
            outErr.statusCode = 502;
            throw outErr;
        }

        // Retry strictly on HTTP 429 or temporary 5xx errors
        if (res.status === 429 || (res.status >= 500 && res.status <= 504)) {
            if (attempt < maxRetries) {
                const retryAfterHeader = res.headers?.get?.('retry-after') || res.headers?.get?.('Retry-After');
                const retryAfterMs = parseRetryAfterMs(retryAfterHeader);
                const delayMs = retryAfterMs !== null ? retryAfterMs : retryBaseDelayMs * Math.pow(2, attempt);
                await sleep(delayMs);
                continue;
            }

            const err = new Error(
                res.status === 429
                    ? 'Temporarily busy: execution rate limit reached. Please retry in a few seconds.'
                    : 'Code execution service is temporarily unavailable. Please try again shortly.'
            );
            err.statusCode = res.status === 429 ? 429 : 503;
            err.code = res.status === 429 ? 'RATE_LIMITED' : 'SERVICE_UNAVAILABLE';
            throw err;
        }

        if (res.status === 401 || res.status === 403) {
            const err = new Error('Code execution service authentication failed. Contact an administrator.');
            err.statusCode = 503;
            err.code = 'AUTH_FAILED';
            throw err;
        }

        if (!res.ok) {
            const err = new Error('Code execution service returned an unexpected response.');
            err.statusCode = 502;
            throw err;
        }

        const data = await res.json();
        const classified = classifyOutcome(data, expectedOutput);

        const timeSec = data?.time !== undefined && data?.time !== null ? parseFloat(data.time) : NaN;
        const executionTimeMs = Number.isFinite(timeSec) ? Math.round(timeSec * 1000) : null;
        const memVal = data?.memory !== undefined && data?.memory !== null ? Number(data.memory) : NaN;
        const memoryKb = Number.isFinite(memVal) ? Math.round(memVal) : null;

        return {
            status: classified.status,
            passed: classified.status === 'accepted',
            stdout: classified.stdout,
            expectedOutput,
            errorOutput: classified.errorOutput,
            executionTimeMs,
            memoryKb,
        };
    }

    const fallbackErr = new Error('Code execution service is temporarily unavailable.');
    fallbackErr.statusCode = 503;
    throw fallbackErr;
};

/**
 * Evaluate submitted source code against an array of test cases sequentially.
 * Returns { configured: false } when ONLINECOMPILER_API_KEY is unset so callers never fabricate results.
 */
exports.evaluateCode = async ({ language, code, testCases = [], hideDetails = false }) => {
    if (!isConfigured()) {
        return {
            configured: false,
            status: 'unavailable',
            message:
                'Code execution provider is not configured on this server. Set ONLINECOMPILER_API_KEY in backend/.env to enable sandboxed execution.',
        };
    }

    if (!ONLINECOMPILER_COMPILERS[language]) {
        return {
            configured: true,
            status: 'error',
            passedCount: 0,
            totalCount: testCases.length,
            errorOutput: `Unsupported language: ${language}`,
            results: [],
        };
    }

    let passedCount = 0;
    let overallStatus = 'accepted';
    let maxTimeMs = null;
    let maxMemoryKb = null;
    let firstError = '';
    const results = [];

    for (let i = 0; i < testCases.length; i += 1) {
        const tc = testCases[i];
        const outcome = await runSingleTestCase(language, code, tc.input, tc.expectedOutput);

        if (outcome.passed) {
            passedCount += 1;
        } else if (overallStatus === 'accepted') {
            overallStatus = outcome.status;
            firstError = outcome.errorOutput;
        }

        if (outcome.executionTimeMs !== null) {
            maxTimeMs = maxTimeMs === null ? outcome.executionTimeMs : Math.max(maxTimeMs, outcome.executionTimeMs);
        }
        if (outcome.memoryKb !== null) {
            maxMemoryKb = maxMemoryKb === null ? outcome.memoryKb : Math.max(maxMemoryKb, outcome.memoryKb);
        }

        if (hideDetails) {
            results.push({
                index: i + 1,
                passed: outcome.passed,
                status: outcome.status,
                executionTimeMs: outcome.executionTimeMs,
                memoryKb: outcome.memoryKb,
            });
        } else {
            results.push({
                index: i + 1,
                passed: outcome.passed,
                status: outcome.status,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: outcome.stdout,
                errorOutput: outcome.errorOutput,
                executionTimeMs: outcome.executionTimeMs,
                memoryKb: outcome.memoryKb,
            });
        }

        // Short-circuit compilation errors to save provider quota
        if (outcome.status === 'compilation_error') break;
    }

    return {
        configured: true,
        status: overallStatus,
        passedCount,
        totalCount: testCases.length,
        executionTimeMs: maxTimeMs,
        memoryKb: maxMemoryKb,
        errorOutput: firstError,
        results,
    };
};

exports.isConfigured = isConfigured;
exports.SUPPORTED_LANGUAGES = Object.keys(ONLINECOMPILER_COMPILERS);
exports.getQueueStats = () => ({
    activeRequests,
    queuedRequests: waitQueue.length,
    ...getConfig(),
});
exports._helpers = {
    normalizeOutput,
    classifyOutcome,
    parseRetryAfterMs,
    getConfig,
    ONLINECOMPILER_COMPILERS,
    _setFetchImpl: (fn) => {
        fetchImpl = fn || ((...args) => fetch(...args));
    },
};
