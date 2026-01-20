'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Play, Pause, Volume2, User, Loader2, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { VoiceOption, VoiceAccent } from '@/types';

interface VoiceSelectorProps {
  selectedVoice: VoiceOption | null;
  onVoiceSelect: (voice: VoiceOption) => void;
}

const ACCENT_LABELS: Record<VoiceAccent, { label: string; flag: string }> = {
  american: { label: 'American', flag: '🇺🇸' },
  british: { label: 'British', flag: '🇬🇧' },
  australian: { label: 'Australian', flag: '🇦🇺' },
  filipino: { label: 'Filipino', flag: '🇵🇭' },
  indian: { label: 'Indian', flag: '🇮🇳' },
  canadian: { label: 'Canadian', flag: '🇨🇦' },
  irish: { label: 'Irish', flag: '🇮🇪' },
  scottish: { label: 'Scottish', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
  'south-african': { label: 'South African', flag: '🇿🇦' },
};

export function VoiceSelector({ selectedVoice, onVoiceSelect }: VoiceSelectorProps) {
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterAccent, setFilterAccent] = useState<VoiceAccent | 'all'>('all');
  const [filterGender, setFilterGender] = useState<'all' | 'male' | 'female'>('all');
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchVoices();
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, []);

  const fetchVoices = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/voices');
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch voices');
      }

      setVoices(data.voices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load voices');
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = async (voice: VoiceOption, e: React.MouseEvent) => {
    e.stopPropagation();

    if (playingVoice === voice.id) {
      // Stop playing
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      setPlayingVoice(null);
      return;
    }

    // Stop any current playback
    if (audio) {
      audio.pause();
    }

    if (voice.previewUrl) {
      const newAudio = new Audio(voice.previewUrl);
      newAudio.onended = () => setPlayingVoice(null);
      newAudio.onerror = () => setPlayingVoice(null);
      setAudio(newAudio);
      setPlayingVoice(voice.id);
      newAudio.play().catch(() => setPlayingVoice(null));
    }
  };

  const filteredVoices = voices.filter(voice => {
    if (filterAccent !== 'all' && voice.accent !== filterAccent) return false;
    if (filterGender !== 'all' && voice.gender !== filterGender) return false;
    return true;
  });

  const groupedVoices = filteredVoices.reduce((acc, voice) => {
    const accent = voice.accent;
    if (!acc[accent]) acc[accent] = [];
    acc[accent].push(voice);
    return acc;
  }, {} as Record<string, VoiceOption[]>);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-accent-500 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-400 mb-4">{error}</p>
        <button onClick={fetchVoices} className="btn-secondary">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-midnight-400" />
          <span className="text-sm text-midnight-400">Filter:</span>
        </div>

        {/* Accent Filter */}
        <select
          value={filterAccent}
          onChange={(e) => setFilterAccent(e.target.value as VoiceAccent | 'all')}
          className="input-field py-2 px-3 text-sm w-auto"
        >
          <option value="all">All Accents</option>
          {Object.entries(ACCENT_LABELS).map(([key, { label, flag }]) => (
            <option key={key} value={key}>
              {flag} {label}
            </option>
          ))}
        </select>

        {/* Gender Filter */}
        <select
          value={filterGender}
          onChange={(e) => setFilterGender(e.target.value as 'all' | 'male' | 'female')}
          className="input-field py-2 px-3 text-sm w-auto"
        >
          <option value="all">All Genders</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>

        <span className="text-sm text-midnight-500 ml-auto">
          {filteredVoices.length} voices
        </span>
      </div>

      {/* Voice Groups */}
      <div className="space-y-8">
        {Object.entries(groupedVoices).map(([accent, accentVoices]) => (
          <div key={accent}>
            {/* Accent Header */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">{ACCENT_LABELS[accent as VoiceAccent]?.flag}</span>
              <h3 className="text-lg font-semibold text-white">
                {ACCENT_LABELS[accent as VoiceAccent]?.label || accent} English
              </h3>
              <span className="text-sm text-midnight-500">
                ({accentVoices.length})
              </span>
            </div>

            {/* Voice Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {accentVoices.map((voice, index) => (
                  <motion.div
                    key={voice.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => onVoiceSelect(voice)}
                    className={cn(
                      'voice-card',
                      selectedVoice?.id === voice.id && 'selected'
                    )}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center',
                          voice.gender === 'male' ? 'bg-blue-500/20' : 'bg-pink-500/20'
                        )}>
                          <User className={cn(
                            'w-5 h-5',
                            voice.gender === 'male' ? 'text-blue-400' : 'text-pink-400'
                          )} />
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{voice.name}</h4>
                          <p className="text-xs text-midnight-400 capitalize">{voice.gender}</p>
                        </div>
                      </div>

                      {/* Preview Button */}
                      {voice.previewUrl && (
                        <button
                          onClick={(e) => handlePreview(voice, e)}
                          className={cn(
                            'p-2 rounded-lg transition-colors',
                            playingVoice === voice.id
                              ? 'bg-accent-500 text-white'
                              : 'bg-midnight-700 text-midnight-400 hover:text-white'
                          )}
                        >
                          {playingVoice === voice.id ? (
                            <Pause size={16} />
                          ) : (
                            <Play size={16} />
                          )}
                        </button>
                      )}
                    </div>

                    {voice.description && (
                      <p className="text-xs text-midnight-400 line-clamp-2">
                        {voice.description}
                      </p>
                    )}

                    {/* Selection Indicator */}
                    {selectedVoice?.id === voice.id && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute top-2 right-2 w-6 h-6 bg-accent-500 rounded-full flex items-center justify-center"
                      >
                        <Mic size={12} className="text-white" />
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      {filteredVoices.length === 0 && (
        <div className="text-center py-12">
          <Volume2 className="w-12 h-12 text-midnight-600 mx-auto mb-4" />
          <p className="text-midnight-400">No voices match your filters</p>
        </div>
      )}
    </div>
  );
}

