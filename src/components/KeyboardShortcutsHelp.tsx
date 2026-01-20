'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { getShortcutsList } from '@/hooks/useKeyboardShortcuts';

interface KeyboardShortcutsHelpProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function KeyboardShortcutsHelp({ isOpen: controlledIsOpen, onClose }: KeyboardShortcutsHelpProps) {
  const [isOpen, setIsOpen] = useState(controlledIsOpen ?? false);
  const shortcuts = getShortcutsList();

  // Sync with controlled prop
  useEffect(() => {
    if (controlledIsOpen !== undefined) {
      setIsOpen(controlledIsOpen);
    }
  }, [controlledIsOpen]);

  // Listen for ? key to toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          setIsOpen(prev => !prev);
        }
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 p-3 bg-midnight-800/90 hover:bg-midnight-700 rounded-xl border border-midnight-600 transition-colors z-40"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard size={20} className="text-midnight-400" />
      </button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50"
            >
              <div className="glass-card p-6 m-4">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent-500/20 flex items-center justify-center">
                      <Keyboard size={20} className="text-accent-500" />
                    </div>
                    <h2 className="text-xl font-semibold text-white">Keyboard Shortcuts</h2>
                  </div>
                  <button
                    onClick={handleClose}
                    className="p-2 hover:bg-midnight-700 rounded-lg transition-colors"
                  >
                    <X size={20} className="text-midnight-400" />
                  </button>
                </div>

                <div className="space-y-2">
                  {shortcuts.map((shortcut, index) => (
                    <motion.div
                      key={shortcut.key}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                      className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-midnight-800/50"
                    >
                      <span className="text-sm text-midnight-300">{shortcut.description}</span>
                      <kbd className="px-2 py-1 text-xs font-mono bg-midnight-700 text-midnight-300 rounded border border-midnight-600">
                        {shortcut.key}
                      </kbd>
                    </motion.div>
                  ))}
                </div>

                <p className="mt-6 text-xs text-midnight-500 text-center">
                  Press <kbd className="px-1.5 py-0.5 bg-midnight-700 rounded text-midnight-400">?</kbd> to toggle this help
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

