'use client';

import { Toaster } from 'sonner';

export function ToastProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'rgba(16, 42, 67, 0.95)',
          border: '1px solid rgba(99, 125, 152, 0.3)',
          color: '#e2e8f0',
          backdropFilter: 'blur(10px)',
        },
        classNames: {
          toast: 'rounded-xl shadow-lg',
          title: 'font-medium',
          description: 'text-sm text-midnight-400',
          actionButton: 'bg-accent-600 text-white',
          cancelButton: 'bg-midnight-700 text-midnight-300',
          success: 'border-green-500/30',
          error: 'border-red-500/30',
          warning: 'border-yellow-500/30',
          info: 'border-blue-500/30',
        },
      }}
      theme="dark"
      richColors
      closeButton
      duration={4000}
    />
  );
}

// Re-export toast for easy importing
export { toast } from 'sonner';

