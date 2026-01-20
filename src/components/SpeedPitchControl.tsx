'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Gauge, Music, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SpeedPitchControlProps {
  speed: number;
  pitch: number;
  onSpeedChange: (speed: number) => void;
  onPitchChange: (pitch: number) => void;
  onReset?: () => void;
  className?: string;
}

export function SpeedPitchControl({
  speed,
  pitch,
  onSpeedChange,
  onPitchChange,
  onReset,
  className,
}: SpeedPitchControlProps) {
  const isDefault = speed === 1.0 && pitch === 0;

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-white">Voice Settings</h4>
        {!isDefault && onReset && (
          <button
            onClick={onReset}
            className="text-xs text-midnight-400 hover:text-white flex items-center gap-1 transition-colors"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        )}
      </div>

      {/* Speed Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge size={14} className="text-midnight-400" />
            <span className="text-sm text-midnight-300">Speed</span>
          </div>
          <span className="text-sm font-mono text-white">{speed.toFixed(2)}x</span>
        </div>
        <div className="relative">
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-midnight-700 rounded-full appearance-none cursor-pointer
                     [&::-webkit-slider-thumb]:appearance-none
                     [&::-webkit-slider-thumb]:w-4
                     [&::-webkit-slider-thumb]:h-4
                     [&::-webkit-slider-thumb]:rounded-full
                     [&::-webkit-slider-thumb]:bg-accent-500
                     [&::-webkit-slider-thumb]:cursor-pointer
                     [&::-webkit-slider-thumb]:transition-transform
                     [&::-webkit-slider-thumb]:hover:scale-110
                     [&::-moz-range-thumb]:w-4
                     [&::-moz-range-thumb]:h-4
                     [&::-moz-range-thumb]:rounded-full
                     [&::-moz-range-thumb]:bg-accent-500
                     [&::-moz-range-thumb]:border-0
                     [&::-moz-range-thumb]:cursor-pointer"
          />
          <div className="flex justify-between text-xs text-midnight-500 mt-1">
            <span>0.5x</span>
            <span>1.0x</span>
            <span>2.0x</span>
          </div>
        </div>
      </div>

      {/* Pitch Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music size={14} className="text-midnight-400" />
            <span className="text-sm text-midnight-300">Pitch</span>
          </div>
          <span className="text-sm font-mono text-white">
            {pitch > 0 ? '+' : ''}{pitch}
          </span>
        </div>
        <div className="relative">
          <input
            type="range"
            min="-20"
            max="20"
            step="1"
            value={pitch}
            onChange={(e) => onPitchChange(parseInt(e.target.value))}
            className="w-full h-2 bg-midnight-700 rounded-full appearance-none cursor-pointer
                     [&::-webkit-slider-thumb]:appearance-none
                     [&::-webkit-slider-thumb]:w-4
                     [&::-webkit-slider-thumb]:h-4
                     [&::-webkit-slider-thumb]:rounded-full
                     [&::-webkit-slider-thumb]:bg-accent-500
                     [&::-webkit-slider-thumb]:cursor-pointer
                     [&::-webkit-slider-thumb]:transition-transform
                     [&::-webkit-slider-thumb]:hover:scale-110
                     [&::-moz-range-thumb]:w-4
                     [&::-moz-range-thumb]:h-4
                     [&::-moz-range-thumb]:rounded-full
                     [&::-moz-range-thumb]:bg-accent-500
                     [&::-moz-range-thumb]:border-0
                     [&::-moz-range-thumb]:cursor-pointer"
          />
          <div className="flex justify-between text-xs text-midnight-500 mt-1">
            <span>Lower</span>
            <span>Normal</span>
            <span>Higher</span>
          </div>
        </div>
      </div>

      {/* Preview indicator */}
      {!isDefault && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-midnight-400 p-2 bg-midnight-800/50 rounded-lg"
        >
          Voice will be {speed !== 1.0 && `${speed > 1 ? 'faster' : 'slower'}`}
          {speed !== 1.0 && pitch !== 0 && ' and '}
          {pitch !== 0 && `${pitch > 0 ? 'higher pitched' : 'lower pitched'}`}
        </motion.div>
      )}
    </div>
  );
}

// Compact version for inline use
export function SpeedPitchBadge({
  speed,
  pitch,
  onClick,
  className,
}: {
  speed: number;
  pitch: number;
  onClick?: () => void;
  className?: string;
}) {
  const isDefault = speed === 1.0 && pitch === 0;
  
  if (isDefault) return null;

  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full',
        'bg-accent-500/20 text-accent-400 hover:bg-accent-500/30 transition-colors',
        className
      )}
    >
      {speed !== 1.0 && <span>{speed}x</span>}
      {speed !== 1.0 && pitch !== 0 && <span>•</span>}
      {pitch !== 0 && <span>{pitch > 0 ? '+' : ''}{pitch}</span>}
    </button>
  );
}

