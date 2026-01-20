'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Edit3, Check, X, Clock, Mic, Trash2 } from 'lucide-react';
import { cn, formatDuration } from '@/lib/utils';
import { TranscriptSegment, VoiceOption } from '@/types';
import { MiniWaveform } from './WaveformVisualizer';

interface DraggableTranscriptProps {
  segments: TranscriptSegment[];
  onSegmentsChange: (segments: TranscriptSegment[]) => void;
  currentTime?: number;
  onSegmentClick?: (segment: TranscriptSegment) => void;
  voices?: VoiceOption[];
  segmentVoices?: Record<string, string>; // segment ID -> voice ID
  onSegmentVoiceChange?: (segmentId: string, voiceId: string) => void;
  allowReorder?: boolean;
  allowDelete?: boolean;
}

interface SortableSegmentProps {
  segment: TranscriptSegment;
  isActive: boolean;
  isEditing: boolean;
  editText: string;
  onEditStart: () => void;
  onEditSave: () => void;
  onEditCancel: () => void;
  onEditChange: (text: string) => void;
  onClick: () => void;
  onDelete?: () => void;
  voice?: VoiceOption;
  voices?: VoiceOption[];
  onVoiceChange?: (voiceId: string) => void;
  allowReorder?: boolean;
  allowDelete?: boolean;
}

function SortableSegment({
  segment,
  isActive,
  isEditing,
  editText,
  onEditStart,
  onEditSave,
  onEditCancel,
  onEditChange,
  onClick,
  onDelete,
  voice,
  voices,
  onVoiceChange,
  allowReorder,
  allowDelete,
}: SortableSegmentProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: segment.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...attributes}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: 0 }}
      className={cn(
        'transcript-segment group relative',
        isActive && 'active',
        isDragging && 'z-50 shadow-xl'
      )}
      onClick={() => !isEditing && onClick()}
    >
      {isEditing ? (
        /* Edit Mode */
        <div className="space-y-3">
          <textarea
            value={editText}
            onChange={(e) => onEditChange(e.target.value)}
            className="input-field min-h-[80px] text-sm resize-none"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex items-center justify-between">
            {/* Voice selector in edit mode */}
            {voices && voices.length > 0 && onVoiceChange && (
              <select
                value={voice?.id || ''}
                onChange={(e) => onVoiceChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="input-field text-xs py-1.5 w-auto"
              >
                <option value="">Default voice</option>
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.accent})
                  </option>
                ))}
              </select>
            )}
            
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={(e) => { e.stopPropagation(); onEditCancel(); }}
                className="btn-secondary text-sm py-1.5 px-3 flex items-center gap-1"
              >
                <X size={14} />
                Cancel
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onEditSave(); }}
                className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1"
              >
                <Check size={14} />
                Save
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* View Mode */
        <div className="flex gap-3">
          {/* Drag Handle */}
          {allowReorder && (
            <button
              {...listeners}
              className="flex-shrink-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity p-1 -ml-2"
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical size={16} className="text-midnight-500" />
            </button>
          )}

          {/* Timestamp & Waveform */}
          <div className="flex-shrink-0 w-20">
            <div className="flex items-center gap-1 text-xs font-mono text-midnight-400">
              <Clock size={10} />
              {formatDuration(segment.startTime)}
            </div>
            <MiniWaveform segments={15} active={isActive} className="mt-1" />
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-midnight-200 leading-relaxed">
              {segment.text}
            </p>
            
            {/* Voice badge */}
            {voice && (
              <div className="flex items-center gap-1 mt-2 text-xs text-accent-400">
                <Mic size={10} />
                {voice.name}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex-shrink-0 flex items-start gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEditStart();
              }}
              className="p-1.5 hover:bg-midnight-700 rounded-lg transition-colors"
            >
              <Edit3 size={14} className="text-midnight-400" />
            </button>
            
            {allowDelete && onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors"
              >
                <Trash2 size={14} className="text-red-400" />
              </button>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function DraggableTranscript({
  segments,
  onSegmentsChange,
  currentTime = 0,
  onSegmentClick,
  voices,
  segmentVoices = {},
  onSegmentVoiceChange,
  allowReorder = true,
  allowDelete = false,
}: DraggableTranscriptProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.id !== over.id) {
        const oldIndex = segments.findIndex((s) => s.id === active.id);
        const newIndex = segments.findIndex((s) => s.id === over.id);
        const newSegments = arrayMove(segments, oldIndex, newIndex);
        
        // Recalculate timings after reorder
        let currentTime = 0;
        const updatedSegments = newSegments.map((segment) => {
          const duration = segment.endTime - segment.startTime;
          const newSegment = {
            ...segment,
            startTime: currentTime,
            endTime: currentTime + duration,
          };
          currentTime += duration;
          return newSegment;
        });
        
        onSegmentsChange(updatedSegments);
      }
    },
    [segments, onSegmentsChange]
  );

  const isActiveSegment = (segment: TranscriptSegment) => {
    return currentTime >= segment.startTime && currentTime < segment.endTime;
  };

  const handleEditStart = (segment: TranscriptSegment) => {
    setEditingId(segment.id);
    setEditText(segment.text);
  };

  const handleEditSave = () => {
    if (!editingId) return;
    
    const newSegments = segments.map((s) =>
      s.id === editingId ? { ...s, text: editText } : s
    );
    onSegmentsChange(newSegments);
    setEditingId(null);
    setEditText('');
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleDelete = (segmentId: string) => {
    const newSegments = segments.filter((s) => s.id !== segmentId);
    onSegmentsChange(newSegments);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={segments} strategy={verticalListSortingStrategy}>
        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
          <AnimatePresence>
            {segments.map((segment) => (
              <SortableSegment
                key={segment.id}
                segment={segment}
                isActive={isActiveSegment(segment)}
                isEditing={editingId === segment.id}
                editText={editText}
                onEditStart={() => handleEditStart(segment)}
                onEditSave={handleEditSave}
                onEditCancel={handleEditCancel}
                onEditChange={setEditText}
                onClick={() => onSegmentClick?.(segment)}
                onDelete={() => handleDelete(segment.id)}
                voice={voices?.find((v) => v.id === segmentVoices[segment.id])}
                voices={voices}
                onVoiceChange={(voiceId) => onSegmentVoiceChange?.(segment.id, voiceId)}
                allowReorder={allowReorder}
                allowDelete={allowDelete}
              />
            ))}
          </AnimatePresence>
        </div>
      </SortableContext>
    </DndContext>
  );
}

