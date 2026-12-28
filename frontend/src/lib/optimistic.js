/**
 * Standard lifecycle states for optimistic mutations across NexHire.
 */
export const MUTATION_STATUS = {
  IDLE: 'idle',
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  REVERTED: 'reverted',
  RETRYING: 'retrying',
};

/**
 * Classifies an Axios/network error so callers can surface accurate,
 * actionable error messages and decide whether a retry is safe.
 */
export function classifyMutationError(err) {
  if (!err) {
    return {
      kind: 'unknown',
      status: null,
      message: 'Something went wrong. Your change was reverted.',
      retryable: true,
    };
  }

  const status = err.response?.status ?? null;
  const serverMessage = err.response?.data?.message;

  if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
    return {
      kind: 'timeout',
      status,
      message: 'Request timed out. Your change was reverted.',
      retryable: true,
    };
  }

  if (!err.response && (err.request || err.message === 'Network Error')) {
    return {
      kind: 'network',
      status: null,
      message: 'Network unavailable. Your change was reverted.',
      retryable: true,
    };
  }

  if (status === 401) {
    return {
      kind: 'unauthorized',
      status,
      message: serverMessage || 'Your session expired. Please sign in again.',
      retryable: false,
    };
  }

  if (status === 403) {
    return {
      kind: 'forbidden',
      status,
      message: serverMessage || 'You do not have permission to perform this action.',
      retryable: false,
    };
  }

  if (status === 404) {
    return {
      kind: 'not_found',
      status,
      message: serverMessage || 'This item no longer exists. Your view was reverted.',
      retryable: false,
    };
  }

  if (status === 409) {
    return {
      kind: 'conflict',
      status,
      message: serverMessage || 'Conflict detected with a newer server update.',
      retryable: false,
    };
  }

  return {
    kind: status && status >= 500 ? 'server' : 'client',
    status,
    message: serverMessage || 'Could not save your change. Reverted to previous state.',
    retryable: status === null || status >= 500 || status === 429,
  };
}

/**
 * Lightweight per-key monotonic version tracker.
 * Guarantees that late/stale responses never overwrite newer optimistic
 * or confirmed updates on the same entity key.
 */
export function createVersionTracker() {
  const versions = new Map();

  return {
    next(key = '__default__') {
      const nextVer = (versions.get(key) || 0) + 1;
      versions.set(key, nextVer);
      return nextVer;
    },
    current(key = '__default__') {
      return versions.get(key) || 0;
    },
    isLatest(key, version) {
      return versions.get(key) === version;
    },
    clear(key) {
      if (key === undefined) {
        versions.clear();
      } else {
        versions.delete(key);
      }
    },
  };
}
