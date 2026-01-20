'use client';

import { useState, useEffect, useCallback } from 'react';

/**
 * Hook for persisting state to localStorage
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options: {
    serialize?: (value: T) => string;
    deserialize?: (value: string) => T;
  } = {}
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const { serialize = JSON.stringify, deserialize = JSON.parse } = options;

  // Get stored value or use initial
  const readValue = useCallback((): T => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? deserialize(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  }, [key, initialValue, deserialize]);

  const [storedValue, setStoredValue] = useState<T>(initialValue);

  // Read from localStorage on mount
  useEffect(() => {
    setStoredValue(readValue());
  }, [readValue]);

  // Update localStorage when value changes
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);
        
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, serialize(valueToStore));
          // Dispatch event for other tabs/windows
          window.dispatchEvent(new StorageEvent('storage', { key, newValue: serialize(valueToStore) }));
        }
      } catch (error) {
        console.warn(`Error setting localStorage key "${key}":`, error);
      }
    },
    [key, serialize, storedValue]
  );

  // Clear the stored value
  const clearValue = useCallback(() => {
    try {
      setStoredValue(initialValue);
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.warn(`Error clearing localStorage key "${key}":`, error);
    }
  }, [key, initialValue]);

  // Listen for changes in other tabs/windows
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === key && event.newValue !== null) {
        try {
          setStoredValue(deserialize(event.newValue));
        } catch {
          // Ignore parse errors
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key, deserialize]);

  return [storedValue, setValue, clearValue];
}

// ============================================================================
// Progress Persistence Types
// ============================================================================

export interface DubbingProgress {
  videoId: string | null;
  videoMetadata: any | null;
  transcript: any | null;
  selectedVoiceId: string | null;
  currentStep: number;
  timestamp: number;
}

const PROGRESS_KEY = 'voicedub-progress';
const PROGRESS_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Hook specifically for dubbing progress persistence
 */
export function useDubbingProgress() {
  const [progress, setProgress, clearProgress] = useLocalStorage<DubbingProgress | null>(
    PROGRESS_KEY,
    null
  );

  // Save progress
  const saveProgress = useCallback(
    (data: Omit<DubbingProgress, 'timestamp'>) => {
      setProgress({
        ...data,
        timestamp: Date.now(),
      });
    },
    [setProgress]
  );

  // Check if saved progress is still valid
  const hasValidProgress = useCallback(() => {
    if (!progress) return false;
    if (!progress.videoId) return false;
    
    // Check age
    const age = Date.now() - progress.timestamp;
    if (age > PROGRESS_MAX_AGE) {
      clearProgress();
      return false;
    }
    
    return true;
  }, [progress, clearProgress]);

  // Restore progress
  const restoreProgress = useCallback(() => {
    if (!hasValidProgress()) return null;
    return progress;
  }, [progress, hasValidProgress]);

  return {
    progress,
    saveProgress,
    clearProgress,
    hasValidProgress,
    restoreProgress,
  };
}

