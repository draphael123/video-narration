'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Loader2 } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';

interface WaveformVisualizerProps {
  audioUrl: string;
  onTimeUpdate?: (currentTime: number) => void;
  onReady?: (duration: number) => void;
  currentTime?: number;
  height?: number;
  waveColor?: string;
  progressColor?: string;
  className?: string;
}

export function WaveformVisualizer({
  audioUrl,
  onTimeUpdate,
  onReady,
  currentTime: externalTime,
  height = 80,
  waveColor = 'rgba(99, 125, 152, 0.5)',
  progressColor = '#ff3366',
  className,
}: WaveformVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let ws: any;

    const initWaveSurfer = async () => {
      try {
        // Dynamic import for client-side only
        const WaveSurfer = (await import('wavesurfer.js')).default;

        ws = WaveSurfer.create({
          container: containerRef.current!,
          waveColor,
          progressColor,
          height,
          barWidth: 2,
          barGap: 1,
          barRadius: 2,
          cursorWidth: 2,
          cursorColor: progressColor,
          normalize: true,
          backend: 'WebAudio',
        });

        wavesurferRef.current = ws;

        ws.on('ready', () => {
          setIsLoading(false);
          const dur = ws.getDuration();
          setDuration(dur);
          onReady?.(dur);
        });

        ws.on('audioprocess', () => {
          const time = ws.getCurrentTime();
          setCurrentTime(time);
          onTimeUpdate?.(time);
        });

        ws.on('play', () => setIsPlaying(true));
        ws.on('pause', () => setIsPlaying(false));
        ws.on('finish', () => setIsPlaying(false));

        ws.on('error', (err: Error) => {
          console.error('WaveSurfer error:', err);
          setError('Failed to load audio');
          setIsLoading(false);
        });

        await ws.load(audioUrl);
      } catch (err) {
        console.error('Failed to initialize WaveSurfer:', err);
        setError('Audio visualization not available');
        setIsLoading(false);
      }
    };

    initWaveSurfer();

    return () => {
      if (ws) {
        ws.destroy();
      }
    };
  }, [audioUrl, height, waveColor, progressColor, onReady, onTimeUpdate]);

  // Sync with external time
  useEffect(() => {
    if (externalTime !== undefined && wavesurferRef.current && !isPlaying) {
      wavesurferRef.current.seekTo(externalTime / duration);
    }
  }, [externalTime, duration, isPlaying]);

  const togglePlayPause = useCallback(() => {
    if (wavesurferRef.current) {
      wavesurferRef.current.playPause();
    }
  }, []);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!wavesurferRef.current || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const progress = (e.clientX - rect.left) / rect.width;
    wavesurferRef.current.seekTo(progress);
  }, []);

  if (error) {
    return (
      <div className={cn('flex items-center justify-center p-4 bg-midnight-800/50 rounded-xl', className)}>
        <p className="text-sm text-midnight-400">{error}</p>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-midnight-800/50 rounded-xl z-10">
          <Loader2 className="w-6 h-6 text-accent-500 animate-spin" />
        </div>
      )}

      {/* Waveform container */}
      <div
        ref={containerRef}
        onClick={handleSeek}
        className="cursor-pointer rounded-xl overflow-hidden bg-midnight-800/30"
      />

      {/* Controls */}
      <div className="flex items-center gap-4 mt-3">
        <button
          onClick={togglePlayPause}
          disabled={isLoading}
          className="p-2 rounded-full bg-midnight-700 hover:bg-midnight-600 transition-colors disabled:opacity-50"
        >
          {isPlaying ? (
            <Pause size={16} className="text-white" />
          ) : (
            <Play size={16} className="text-white ml-0.5" />
          )}
        </button>
        
        <span className="text-xs font-mono text-midnight-400">
          {formatDuration(currentTime)} / {formatDuration(duration)}
        </span>
      </div>
    </div>
  );
}

// Simplified waveform bars for transcript segments
export function MiniWaveform({ 
  segments = 20, 
  active = false,
  className,
}: { 
  segments?: number; 
  active?: boolean;
  className?: string;
}) {
  const bars = Array.from({ length: segments }, (_, i) => {
    // Generate pseudo-random heights
    const height = 20 + Math.sin(i * 0.5) * 15 + Math.cos(i * 0.3) * 10;
    return Math.max(10, Math.min(100, height));
  });

  return (
    <div className={cn('flex items-center gap-0.5 h-6', className)}>
      {bars.map((height, i) => (
        <motion.div
          key={i}
          initial={{ scaleY: 0 }}
          animate={{ 
            scaleY: 1,
            backgroundColor: active ? '#ff3366' : 'rgba(99, 125, 152, 0.5)',
          }}
          transition={{ delay: i * 0.02 }}
          className="w-1 rounded-full origin-bottom"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}

