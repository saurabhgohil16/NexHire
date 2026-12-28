import { useEffect, useState } from 'react';

/**
 * Delays updating a value until the caller stops changing it for `delayMs`.
 * Prevents excessive API requests while typing in search/filter inputs.
 */
export function useDebouncedValue(value, delayMs = 250) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export default useDebouncedValue;
