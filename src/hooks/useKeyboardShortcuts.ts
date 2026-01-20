'use client';

import { useEffect, useCallback, useRef } from 'react';

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
  action: () => void;
  description?: string;
  enabled?: boolean;
}

interface UseKeyboardShortcutsOptions {
  enabled?: boolean;
  preventDefault?: boolean;
}

export function useKeyboardShortcuts(
  shortcuts: ShortcutConfig[],
  options: UseKeyboardShortcutsOptions = {}
) {
  const { enabled = true, preventDefault = true } = options;
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcutsRef.current) {
        if (shortcut.enabled === false) continue;

        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const metaMatch = shortcut.meta ? event.metaKey : true;

        if (keyMatch && ctrlMatch && shiftMatch && altMatch && metaMatch) {
          if (preventDefault) {
            event.preventDefault();
          }
          shortcut.action();
          break;
        }
      }
    },
    [preventDefault]
  );

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, handleKeyDown]);
}

// Common video player shortcuts
export function useVideoPlayerShortcuts(options: {
  onPlayPause?: () => void;
  onSeekForward?: () => void;
  onSeekBackward?: () => void;
  onMuteToggle?: () => void;
  onFullscreen?: () => void;
  enabled?: boolean;
}) {
  const shortcuts: ShortcutConfig[] = [
    {
      key: ' ',
      action: () => options.onPlayPause?.(),
      description: 'Play/Pause',
      enabled: !!options.onPlayPause,
    },
    {
      key: 'k',
      action: () => options.onPlayPause?.(),
      description: 'Play/Pause (YouTube style)',
      enabled: !!options.onPlayPause,
    },
    {
      key: 'ArrowRight',
      action: () => options.onSeekForward?.(),
      description: 'Seek forward 10s',
      enabled: !!options.onSeekForward,
    },
    {
      key: 'l',
      action: () => options.onSeekForward?.(),
      description: 'Seek forward (YouTube style)',
      enabled: !!options.onSeekForward,
    },
    {
      key: 'ArrowLeft',
      action: () => options.onSeekBackward?.(),
      description: 'Seek backward 10s',
      enabled: !!options.onSeekBackward,
    },
    {
      key: 'j',
      action: () => options.onSeekBackward?.(),
      description: 'Seek backward (YouTube style)',
      enabled: !!options.onSeekBackward,
    },
    {
      key: 'm',
      action: () => options.onMuteToggle?.(),
      description: 'Mute/Unmute',
      enabled: !!options.onMuteToggle,
    },
    {
      key: 'f',
      action: () => options.onFullscreen?.(),
      description: 'Toggle fullscreen',
      enabled: !!options.onFullscreen,
    },
  ];

  useKeyboardShortcuts(shortcuts, { enabled: options.enabled ?? true });
}

// App navigation shortcuts
export function useAppShortcuts(options: {
  onNextStep?: () => void;
  onPrevStep?: () => void;
  onReset?: () => void;
  enabled?: boolean;
}) {
  const shortcuts: ShortcutConfig[] = [
    {
      key: 'ArrowRight',
      alt: true,
      action: () => options.onNextStep?.(),
      description: 'Next step',
      enabled: !!options.onNextStep,
    },
    {
      key: 'ArrowLeft',
      alt: true,
      action: () => options.onPrevStep?.(),
      description: 'Previous step',
      enabled: !!options.onPrevStep,
    },
    {
      key: 'r',
      ctrl: true,
      shift: true,
      action: () => options.onReset?.(),
      description: 'Reset',
      enabled: !!options.onReset,
    },
  ];

  useKeyboardShortcuts(shortcuts, { enabled: options.enabled ?? true });
}

// Keyboard shortcuts help overlay
export function getShortcutsList(): { key: string; description: string }[] {
  return [
    { key: 'Space / K', description: 'Play/Pause video' },
    { key: '← / J', description: 'Seek backward 10 seconds' },
    { key: '→ / L', description: 'Seek forward 10 seconds' },
    { key: 'M', description: 'Mute/Unmute' },
    { key: 'F', description: 'Toggle fullscreen' },
    { key: 'Alt + →', description: 'Next step' },
    { key: 'Alt + ←', description: 'Previous step' },
    { key: '?', description: 'Show keyboard shortcuts' },
  ];
}

