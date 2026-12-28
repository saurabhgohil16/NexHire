import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MUTATION_STATUS,
  classifyMutationError,
  createVersionTracker,
} from '@/lib/optimistic';

/**
 * Reusable Optimistic UI hook for NexHire (zero external dependencies).
 *
 * Guarantees:
 * - Immediate optimistic state patch via `applyOptimistic`.
 * - Snapshot capture & automatic rollback when the backend request fails
 *   (only if this request is still the latest for its entity `key`).
 * - Per-key monotonic versioning to drop stale out-of-order responses.
 * - Optional in-flight deduplication (`dedupe: true`) to prevent duplicate writes.
 * - Unmount safety (avoids setState on unmounted components while still letting
 *   the server request finish).
 * - Exposes lifecycle status (`idle`, `pending`, `confirmed`, `failed`, `reverted`, `retrying`)
 *   plus a `retryLast()` helper for recoverable failures.
 */
export function useOptimisticMutation() {
  const trackerRef = useRef(null);
  if (!trackerRef.current) trackerRef.current = createVersionTracker();

  const mountedRef = useRef(true);
  const inFlightRef = useRef(new Set());
  const lastArgsRef = useRef(null);
  const confirmTimerRef = useRef(null);

  const [statusByKey, setStatusByKey] = useState({});
  const [errorByKey, setErrorByKey] = useState({});

  useEffect(() => {
    mountedRef.current = true;
    const timerMap = confirmTimerRef;
    return () => {
      mountedRef.current = false;
      if (timerMap.current) clearTimeout(timerMap.current);
    };
  }, []);

  const setKeyState = useCallback((key, status, error = null) => {
    if (!mountedRef.current) return;
    setStatusByKey((prev) =>
      prev[key] === status ? prev : { ...prev, [key]: status }
    );
    setErrorByKey((prev) => {
      if (error === null && prev[key] == null) return prev;
      return { ...prev, [key]: error };
    });
  }, []);

  const execute = useCallback(
    async ({
      key = '__default__',
      applyOptimistic,
      request,
      onConfirm,
      onRollback,
      onError,
      dedupe = false,
      isRetry = false,
      confirmResetMs = 1800,
    }) => {
      if (dedupe && inFlightRef.current.has(key)) {
        return { skipped: true };
      }

      const tracker = trackerRef.current;
      const version = tracker.next(key);

      if (dedupe) inFlightRef.current.add(key);

      // Save snapshot returned by applyOptimistic for deterministic rollback
      const snapshot = typeof applyOptimistic === 'function' ? applyOptimistic() : undefined;

      setKeyState(key, isRetry ? MUTATION_STATUS.RETRYING : MUTATION_STATUS.PENDING, null);

      const invocation = {
        key,
        applyOptimistic,
        request,
        onConfirm,
        onRollback,
        onError,
        dedupe,
        confirmResetMs,
      };
      lastArgsRef.current = { ...lastArgsRef.current, [key]: invocation };

      try {
        const result = await request();

        // Ignore stale response if a newer interaction has already started for this key
        if (!tracker.isLatest(key, version)) {
          return { stale: true, data: result };
        }

        if (mountedRef.current && typeof onConfirm === 'function') {
          onConfirm(result, snapshot);
        }

        setKeyState(key, MUTATION_STATUS.CONFIRMED, null);

        if (confirmResetMs > 0 && mountedRef.current) {
          setTimeout(() => {
            if (mountedRef.current && tracker.isLatest(key, version)) {
              setStatusByKey((prev) =>
                prev[key] === MUTATION_STATUS.CONFIRMED
                  ? { ...prev, [key]: MUTATION_STATUS.IDLE }
                  : prev
              );
            }
          }, confirmResetMs);
        }

        return { ok: true, data: result };
      } catch (err) {
        const info = classifyMutationError(err);

        // Only roll back if this failed request is still the newest write for this key
        if (tracker.isLatest(key, version)) {
          if (mountedRef.current && typeof onRollback === 'function') {
            onRollback(snapshot, info);
          }

          setKeyState(
            key,
            typeof onRollback === 'function'
              ? MUTATION_STATUS.REVERTED
              : MUTATION_STATUS.FAILED,
            info
          );

          if (mountedRef.current && typeof onError === 'function') {
            onError(info, () =>
              execute({ ...invocation, isRetry: true })
            );
          }
        }

        return { ok: false, error: info };
      } finally {
        if (dedupe) inFlightRef.current.delete(key);
      }
    },
    [setKeyState]
  );

  const retry = useCallback(
    (key = '__default__') => {
      const saved = lastArgsRef.current?.[key];
      if (!saved) return Promise.resolve({ skipped: true });
      return execute({ ...saved, isRetry: true });
    },
    [execute]
  );

  const getStatus = useCallback(
    (key = '__default__') => statusByKey[key] || MUTATION_STATUS.IDLE,
    [statusByKey]
  );

  const getError = useCallback(
    (key = '__default__') => errorByKey[key] || null,
    [errorByKey]
  );

  const isPending = useCallback(
    (key = '__default__') => {
      const s = statusByKey[key];
      return s === MUTATION_STATUS.PENDING || s === MUTATION_STATUS.RETRYING;
    },
    [statusByKey]
  );

  const hasAnyPending = Object.values(statusByKey).some(
    (s) => s === MUTATION_STATUS.PENDING || s === MUTATION_STATUS.RETRYING
  );

  return {
    execute,
    retry,
    getStatus,
    getError,
    isPending,
    hasAnyPending,
    statusByKey,
    errorByKey,
  };
}

export default useOptimisticMutation;
