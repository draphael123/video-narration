import type { Metadata } from 'next';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'VoiceDub Pro - AI Video Dubbing',
  description: 'Transform your videos with AI-powered voice dubbing. Upload, transcribe, and generate dubbed versions with different accents.',
  keywords: 'video dubbing, AI voice, text to speech, transcription, voice accent',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="mesh-bg grid-bg min-h-screen">
        <ErrorBoundary>
          {children}
          <ToastProvider />
        </ErrorBoundary>
      </body>
    </html>
  );
}
