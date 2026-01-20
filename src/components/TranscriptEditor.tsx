'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit3, Check, X, Clock, AlertTriangle, Save } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';
import { Transcript, TranscriptSegment } from '@/types';

interface TranscriptEditorProps {
  transcript: Transcript;
  onTranscriptUpdate: (transcript: Transcript) => void;
  currentTime?: number;
  onSegmentClick?: (segment: TranscriptSegment) => void;
}

export function TranscriptEditor({
  transcript,
  onTranscriptUpdate,
  currentTime = 0,
  onSegmentClick,
}: TranscriptEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  const handleEditStart = (segment: TranscriptSegment) => {
    setEditingId(segment.id);
    setEditText(segment.text);
  };

  const handleEditSave = (segmentId: string) => {
    const updatedSegments = transcript.segments.map(seg =>
      seg.id === segmentId ? { ...seg, text: editText } : seg
    );

    const updatedTranscript: Transcript = {
      ...transcript,
      segments: updatedSegments,
      fullText: updatedSegments.map(s => s.text).join(' '),
    };

    onTranscriptUpdate(updatedTranscript);
    setEditingId(null);
    setEditText('');
    setHasChanges(true);
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  const isActiveSegment = (segment: TranscriptSegment) => {
    return currentTime >= segment.startTime && currentTime < segment.endTime;
  };

  const getConfidenceColor = (confidence?: number) => {
    if (!confidence) return 'text-midnight-400';
    if (confidence >= 0.9) return 'text-green-400';
    if (confidence >= 0.7) return 'text-yellow-400';
    return 'text-orange-400';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Transcript</h3>
          <p className="text-sm text-midnight-400">
            {transcript.segments.length} segments • {formatDuration(transcript.duration)}
          </p>
        </div>

        {hasChanges && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-sm text-green-400"
          >
            <Check size={16} />
            Changes saved
          </motion.div>
        )}
      </div>

      {/* Segments List */}
      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
        <AnimatePresence>
          {transcript.segments.map((segment, index) => (
            <motion.div
              key={segment.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className={cn(
                'transcript-segment group',
                isActiveSegment(segment) && 'active'
              )}
              onClick={() => !editingId && onSegmentClick?.(segment)}
            >
              {editingId === segment.id ? (
                /* Edit Mode */
                <div className="space-y-3">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="input-field min-h-[80px] text-sm resize-none"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      onClick={handleEditCancel}
                      className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1"
                    >
                      <X size={14} />
                      Cancel
                    </button>
                    <button
                      onClick={() => handleEditSave(segment.id)}
                      className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1"
                    >
                      <Save size={14} />
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                /* View Mode */
                <div className="flex gap-4">
                  {/* Timestamp */}
                  <div className="flex-shrink-0 text-xs font-mono text-midnight-400 pt-0.5">
                    <div className="flex items-center gap-1">
                      <Clock size={12} />
                      {formatDuration(segment.startTime)}
                    </div>
                  </div>

                  {/* Text */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-midnight-200 leading-relaxed">
                      {segment.text}
                    </p>
                    
                    {/* Confidence indicator */}
                    {segment.confidence !== undefined && segment.confidence < 0.8 && (
                      <div className={cn(
                        'flex items-center gap-1 mt-1 text-xs',
                        getConfidenceColor(segment.confidence)
                      )}>
                        <AlertTriangle size={12} />
                        Low confidence ({Math.round(segment.confidence * 100)}%)
                      </div>
                    )}
                  </div>

                  {/* Edit Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditStart(segment);
                    }}
                    className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-midnight-700 rounded-lg"
                  >
                    <Edit3 size={14} className="text-midnight-400" />
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Full Text Preview */}
      <details className="group">
        <summary className="cursor-pointer text-sm text-midnight-400 hover:text-midnight-300 transition-colors">
          View full transcript text
        </summary>
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-2 p-4 bg-midnight-800/50 rounded-xl"
        >
          <p className="text-sm text-midnight-300 leading-relaxed whitespace-pre-wrap">
            {transcript.fullText}
          </p>
        </motion.div>
      </details>
    </div>
  );
}

