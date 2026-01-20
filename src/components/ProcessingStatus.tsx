'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Loader2, CheckCircle, XCircle, Clock, 
  Music, FileAudio, Video, Wand2, 
  Download, AlertTriangle 
} from 'lucide-react';
import { cn, formatTimeRemaining } from '@/lib/utils';
import { ProcessingJob, ProcessingStage } from '@/types';

interface ProcessingStatusProps {
  jobId: string;
  onComplete: (outputPath: string) => void;
  onError: (error: string) => void;
}

const STAGE_INFO: Record<ProcessingStage, { label: string; icon: React.ReactNode }> = {
  uploading: { label: 'Uploading video', icon: <Video size={20} /> },
  extracting_audio: { label: 'Extracting audio', icon: <FileAudio size={20} /> },
  transcribing: { label: 'Transcribing', icon: <Wand2 size={20} /> },
  generating_speech: { label: 'Generating dubbed audio', icon: <Music size={20} /> },
  syncing_audio: { label: 'Syncing audio timing', icon: <Clock size={20} /> },
  encoding_video: { label: 'Encoding final video', icon: <Video size={20} /> },
  finalizing: { label: 'Finalizing', icon: <CheckCircle size={20} /> },
  complete: { label: 'Complete', icon: <CheckCircle size={20} /> },
};

export function ProcessingStatus({ jobId, onComplete, onError }: ProcessingStatusProps) {
  const [job, setJob] = useState<ProcessingJob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const pollInterval = setInterval(fetchJobStatus, 1000);
    fetchJobStatus(); // Initial fetch
    return () => clearInterval(pollInterval);
  }, [jobId]);

  const fetchJobStatus = async () => {
    try {
      const response = await fetch(`/api/job-status/${jobId}`);
      const data = await response.json();

      if (!data.success || !data.job) {
        throw new Error(data.error || 'Failed to get job status');
      }

      setJob(data.job);

      if (data.job.status === 'completed' && data.job.outputPath) {
        onComplete(data.job.outputPath);
      } else if (data.job.status === 'failed') {
        onError(data.job.error || 'Processing failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get status');
    }
  };

  if (error) {
    return (
      <div className="glass-card p-8 text-center">
        <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-white mb-2">Error</h3>
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="glass-card p-8 text-center">
        <Loader2 className="w-12 h-12 text-accent-500 mx-auto animate-spin" />
        <p className="text-midnight-400 mt-4">Loading...</p>
      </div>
    );
  }

  const stageInfo = STAGE_INFO[job.stage];
  const stages = Object.keys(STAGE_INFO) as ProcessingStage[];
  const currentStageIndex = stages.indexOf(job.stage);

  return (
    <div className="glass-card p-8">
      {/* Main Status */}
      <div className="text-center mb-8">
        {job.status === 'completed' ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-500/20 mb-4"
          >
            <CheckCircle className="w-10 h-10 text-green-500" />
          </motion.div>
        ) : job.status === 'failed' ? (
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/20 mb-4">
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
        ) : (
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent-500/20 mb-4 animate-pulse-glow">
            <div className="text-accent-500">
              {stageInfo.icon}
            </div>
          </div>
        )}

        <h3 className="text-xl font-semibold text-white mb-2">
          {job.status === 'completed' 
            ? 'Dubbing Complete!' 
            : job.status === 'failed'
            ? 'Processing Failed'
            : stageInfo.label}
        </h3>

        {job.status === 'processing' && job.estimatedTimeRemaining && (
          <p className="text-midnight-400 text-sm">
            {formatTimeRemaining(job.estimatedTimeRemaining)}
          </p>
        )}

        {job.status === 'failed' && job.error && (
          <p className="text-red-400 text-sm mt-2 flex items-center justify-center gap-2">
            <AlertTriangle size={16} />
            {job.error}
          </p>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-midnight-400">Progress</span>
          <span className="text-sm font-medium text-white">{job.progress}%</span>
        </div>
        <div className="progress-bar h-3">
          <motion.div
            className="progress-bar-fill"
            initial={{ width: 0 }}
            animate={{ width: `${job.progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Stage Progress */}
      <div className="space-y-2">
        {stages.slice(0, -1).map((stage, index) => {
          const info = STAGE_INFO[stage];
          const isCompleted = index < currentStageIndex;
          const isCurrent = index === currentStageIndex;
          const isPending = index > currentStageIndex;

          return (
            <motion.div
              key={stage}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={cn(
                'flex items-center gap-3 p-3 rounded-lg transition-colors',
                isCurrent && 'bg-accent-500/10',
                isCompleted && 'opacity-60'
              )}
            >
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center',
                isCompleted && 'bg-green-500/20 text-green-500',
                isCurrent && 'bg-accent-500/20 text-accent-500',
                isPending && 'bg-midnight-700 text-midnight-500'
              )}>
                {isCompleted ? (
                  <CheckCircle size={16} />
                ) : isCurrent ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <span className="text-xs font-medium">{index + 1}</span>
                )}
              </div>

              <span className={cn(
                'text-sm',
                isCurrent ? 'text-white font-medium' : 'text-midnight-400'
              )}>
                {info.label}
              </span>

              {isCurrent && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="ml-auto"
                >
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                        className="w-1.5 h-1.5 rounded-full bg-accent-500"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

