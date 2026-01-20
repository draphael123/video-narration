'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Loader2, Volume2, Type, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { VoiceOption } from '@/types';
import { toast } from './ToastProvider';

interface VoicePreviewProps {
  voice: VoiceOption;
  customText?: string;
  onCustomTextChange?: (text: string) => void;
  className?: string;
}

const SAMPLE_TEXTS = [
  "Hello! This is a sample of my voice. I hope you like how I sound!",
  "Welcome to VoiceDub Pro. Let me show you how I can transform your videos.",
  "The quick brown fox jumps over the lazy dog. This sentence contains every letter of the alphabet.",
  "In the beginning, there was silence. Now, let my voice bring your content to life.",
];

export function VoicePreview({ voice, customText, onCustomTextChange, className }: VoicePreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [localText, setLocalText] = useState(customText || SAMPLE_TEXTS[0]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      // Cleanup audio URL on unmount
      if (generatedAudioUrl) {
        URL.revokeObjectURL(generatedAudioUrl);
      }
    };
  }, [generatedAudioUrl]);

  const handlePlayPreview = async () => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    // If there's a preview URL from the provider, use it
    if (voice.previewUrl) {
      playAudio(voice.previewUrl);
      return;
    }

    // Otherwise, generate preview with custom text
    await generatePreview();
  };

  const generatePreview = async () => {
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/preview-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceId: voice.id,
          text: localText,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate preview');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      // Cleanup previous URL
      if (generatedAudioUrl) {
        URL.revokeObjectURL(generatedAudioUrl);
      }
      
      setGeneratedAudioUrl(url);
      playAudio(url);
    } catch (error) {
      console.error('Preview generation error:', error);
      toast.error('Failed to generate voice preview');
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = (url: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => {
      setIsPlaying(false);
      toast.error('Failed to play audio');
    };

    audio.play().catch(() => {
      setIsPlaying(false);
    });
  };

  const handleTextChange = (text: string) => {
    setLocalText(text);
    onCustomTextChange?.(text);
    // Clear cached audio when text changes
    if (generatedAudioUrl) {
      URL.revokeObjectURL(generatedAudioUrl);
      setGeneratedAudioUrl(null);
    }
  };

  const selectRandomText = () => {
    const randomIndex = Math.floor(Math.random() * SAMPLE_TEXTS.length);
    handleTextChange(SAMPLE_TEXTS[randomIndex]);
  };

  return (
    <div className={cn('space-y-3', className)}>
      {/* Play Button */}
      <div className="flex items-center gap-3">
        <button
          onClick={handlePlayPreview}
          disabled={isLoading}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-xl transition-all',
            isPlaying
              ? 'bg-accent-600 text-white'
              : 'bg-midnight-700 text-white hover:bg-midnight-600',
            isLoading && 'opacity-50 cursor-wait'
          )}
        >
          {isLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : isPlaying ? (
            <Pause size={16} />
          ) : (
            <Play size={16} />
          )}
          <span className="text-sm font-medium">
            {isLoading ? 'Generating...' : isPlaying ? 'Stop' : 'Preview'}
          </span>
        </button>

        <button
          onClick={() => setShowCustomInput(!showCustomInput)}
          className={cn(
            'p-2 rounded-lg transition-colors',
            showCustomInput
              ? 'bg-accent-500/20 text-accent-400'
              : 'bg-midnight-700 text-midnight-400 hover:text-white'
          )}
          title="Custom preview text"
        >
          <Type size={16} />
        </button>
      </div>

      {/* Custom Text Input */}
      <AnimatePresence>
        {showCustomInput && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 p-3 bg-midnight-800/50 rounded-xl">
              <div className="flex items-center justify-between">
                <label className="text-xs text-midnight-400">
                  Custom preview text
                </label>
                <button
                  onClick={selectRandomText}
                  className="text-xs text-accent-400 hover:text-accent-300 flex items-center gap-1"
                >
                  <Sparkles size={12} />
                  Random
                </button>
              </div>
              <textarea
                value={localText}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="Type text to hear how this voice sounds..."
                className="input-field text-sm min-h-[80px] resize-none"
                maxLength={500}
              />
              <p className="text-xs text-midnight-500 text-right">
                {localText.length}/500
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Inline preview button for voice cards
export function VoicePreviewButton({
  voice,
  className,
}: {
  voice: VoiceOption;
  className?: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    if (!voice.previewUrl) {
      toast.info('No preview available for this voice');
      return;
    }

    setIsLoading(true);
    const audio = new Audio(voice.previewUrl);
    audioRef.current = audio;

    audio.oncanplay = () => setIsLoading(false);
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => {
      setIsPlaying(false);
      setIsLoading(false);
    };

    audio.play().catch(() => {
      setIsPlaying(false);
      setIsLoading(false);
    });
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  return (
    <button
      onClick={handleClick}
      className={cn(
        'p-2 rounded-lg transition-colors',
        isPlaying
          ? 'bg-accent-500 text-white'
          : 'bg-midnight-700 text-midnight-400 hover:text-white',
        className
      )}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : isPlaying ? (
        <Pause size={16} />
      ) : (
        <Volume2 size={16} />
      )}
    </button>
  );
}

