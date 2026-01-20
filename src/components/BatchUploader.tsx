'use client';

import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, X, Film, CheckCircle, AlertCircle, Loader2, 
  Trash2, Play, Pause, Settings 
} from 'lucide-react';
import { cn, formatFileSize, SUPPORTED_VIDEO_EXTENSIONS } from '@/lib/utils';
import { VoiceOption } from '@/types';
import { toast } from './ToastProvider';

interface BatchVideo {
  id: string;
  file: File;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
  videoId?: string;
  outputUrl?: string;
}

interface BatchUploaderProps {
  selectedVoice: VoiceOption | null;
  onSelectVoice: () => void;
  onProcessComplete?: (videos: BatchVideo[]) => void;
}

export function BatchUploader({ selectedVoice, onSelectVoice, onProcessComplete }: BatchUploaderProps) {
  const [videos, setVideos] = useState<BatchVideo[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const addVideos = useCallback((files: FileList) => {
    const newVideos: BatchVideo[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isValid = SUPPORTED_VIDEO_EXTENSIONS.some(ext => 
        file.name.toLowerCase().endsWith(ext)
      );
      
      if (!isValid) {
        toast.error(`${file.name}: Unsupported format`);
        continue;
      }

      // Check for duplicates
      if (videos.some(v => v.file.name === file.name && v.file.size === file.size)) {
        toast.warning(`${file.name}: Already added`);
        continue;
      }

      newVideos.push({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        status: 'pending',
        progress: 0,
      });
    }

    if (newVideos.length > 0) {
      setVideos(prev => [...prev, ...newVideos]);
      toast.success(`Added ${newVideos.length} video${newVideos.length > 1 ? 's' : ''}`);
    }
  }, [videos]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addVideos(e.dataTransfer.files);
    }
  }, [addVideos]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addVideos(e.target.files);
    }
    // Reset input
    e.target.value = '';
  }, [addVideos]);

  const removeVideo = useCallback((id: string) => {
    setVideos(prev => prev.filter(v => v.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setVideos([]);
  }, []);

  const processAll = async () => {
    if (!selectedVoice) {
      toast.error('Please select a voice first');
      onSelectVoice();
      return;
    }

    if (videos.length === 0) {
      toast.error('No videos to process');
      return;
    }

    setIsProcessing(true);
    const results: BatchVideo[] = [];

    for (let i = 0; i < videos.length; i++) {
      const video = videos[i];
      
      // Update status to uploading
      setVideos(prev => prev.map(v => 
        v.id === video.id ? { ...v, status: 'uploading', progress: 0 } : v
      ));

      try {
        // Upload video
        const formData = new FormData();
        formData.append('video', video.file);

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        const uploadData = await uploadResponse.json();
        if (!uploadData.success) throw new Error(uploadData.error);

        setVideos(prev => prev.map(v => 
          v.id === video.id ? { ...v, videoId: uploadData.videoId, progress: 25 } : v
        ));

        // Transcribe
        setVideos(prev => prev.map(v => 
          v.id === video.id ? { ...v, status: 'processing', progress: 30 } : v
        ));

        const transcribeResponse = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId: uploadData.videoId }),
        });

        const transcribeData = await transcribeResponse.json();
        if (!transcribeData.success) throw new Error(transcribeData.error);

        setVideos(prev => prev.map(v => 
          v.id === video.id ? { ...v, progress: 50 } : v
        ));

        // Generate dub
        const dubResponse = await fetch('/api/generate-dub', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId: uploadData.videoId,
            voiceId: selectedVoice.id,
            transcript: transcribeData.transcript,
          }),
        });

        const dubData = await dubResponse.json();
        if (!dubData.success) throw new Error(dubData.error);

        // Poll for completion
        let completed = false;
        while (!completed) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          const statusResponse = await fetch(`/api/job-status/${dubData.jobId}`);
          const statusData = await statusResponse.json();
          
          if (statusData.job?.status === 'completed') {
            completed = true;
            setVideos(prev => prev.map(v => 
              v.id === video.id ? { 
                ...v, 
                status: 'completed', 
                progress: 100,
                outputUrl: `/api/download/${uploadData.videoId}`,
              } : v
            ));
            results.push({ ...video, status: 'completed', outputUrl: `/api/download/${uploadData.videoId}` });
          } else if (statusData.job?.status === 'failed') {
            throw new Error(statusData.job.error || 'Processing failed');
          } else {
            // Update progress
            setVideos(prev => prev.map(v => 
              v.id === video.id ? { ...v, progress: 50 + (statusData.job?.progress || 0) * 0.5 } : v
            ));
          }
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Processing failed';
        setVideos(prev => prev.map(v => 
          v.id === video.id ? { ...v, status: 'error', error: errorMessage } : v
        ));
        results.push({ ...video, status: 'error', error: errorMessage });
      }
    }

    setIsProcessing(false);
    
    const successful = results.filter(r => r.status === 'completed').length;
    const failed = results.filter(r => r.status === 'error').length;
    
    if (successful > 0) {
      toast.success(`Processed ${successful} video${successful > 1 ? 's' : ''} successfully`);
    }
    if (failed > 0) {
      toast.error(`${failed} video${failed > 1 ? 's' : ''} failed`);
    }
    
    onProcessComplete?.(results);
  };

  const downloadAll = () => {
    const completed = videos.filter(v => v.status === 'completed' && v.outputUrl);
    completed.forEach((video, index) => {
      setTimeout(() => {
        window.open(video.outputUrl, '_blank');
      }, index * 500);
    });
  };

  const completedCount = videos.filter(v => v.status === 'completed').length;
  const pendingCount = videos.filter(v => v.status === 'pending' || v.status === 'uploading' || v.status === 'processing').length;

  return (
    <div className="space-y-6">
      {/* Voice Selection */}
      <div className="flex items-center gap-4 p-4 bg-midnight-800/50 rounded-xl">
        <Settings size={20} className="text-midnight-400" />
        <div className="flex-1">
          <p className="text-sm text-midnight-400">Selected Voice</p>
          {selectedVoice ? (
            <p className="text-white font-medium">
              {selectedVoice.name} ({selectedVoice.accent})
            </p>
          ) : (
            <p className="text-midnight-500">No voice selected</p>
          )}
        </div>
        <button onClick={onSelectVoice} className="btn-secondary text-sm">
          {selectedVoice ? 'Change' : 'Select Voice'}
        </button>
      </div>

      {/* Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
          dragActive
            ? 'border-accent-500 bg-accent-500/10'
            : 'border-midnight-600 hover:border-midnight-500 bg-midnight-800/30'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={SUPPORTED_VIDEO_EXTENSIONS.join(',')}
          onChange={handleFileSelect}
          className="hidden"
          multiple
        />
        <Upload className="w-10 h-10 text-midnight-500 mx-auto mb-3" />
        <p className="text-white font-medium">Drop videos here</p>
        <p className="text-sm text-midnight-400">or click to browse (multiple files)</p>
      </div>

      {/* Video List */}
      {videos.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-white">
              {videos.length} video{videos.length > 1 ? 's' : ''}
            </h3>
            <button
              onClick={clearAll}
              disabled={isProcessing}
              className="text-sm text-midnight-400 hover:text-red-400 transition-colors disabled:opacity-50"
            >
              Clear all
            </button>
          </div>

          <AnimatePresence>
            {videos.map((video) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex items-center gap-4 p-4 bg-midnight-800/50 rounded-xl"
              >
                <div className="w-10 h-10 rounded-lg bg-midnight-700 flex items-center justify-center flex-shrink-0">
                  {video.status === 'completed' ? (
                    <CheckCircle size={20} className="text-green-500" />
                  ) : video.status === 'error' ? (
                    <AlertCircle size={20} className="text-red-500" />
                  ) : video.status === 'pending' ? (
                    <Film size={20} className="text-midnight-400" />
                  ) : (
                    <Loader2 size={20} className="text-accent-500 animate-spin" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{video.file.name}</p>
                  <p className="text-xs text-midnight-400">
                    {formatFileSize(video.file.size)}
                    {video.error && <span className="text-red-400 ml-2">{video.error}</span>}
                  </p>
                  
                  {(video.status === 'uploading' || video.status === 'processing') && (
                    <div className="progress-bar h-1 mt-2">
                      <motion.div
                        className="progress-bar-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${video.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                {video.status === 'completed' && video.outputUrl && (
                  <a
                    href={video.outputUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary text-sm py-1.5"
                  >
                    Download
                  </a>
                )}

                {video.status === 'pending' && (
                  <button
                    onClick={() => removeVideo(video.id)}
                    className="p-2 hover:bg-midnight-700 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} className="text-midnight-400" />
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-midnight-700">
            <div className="text-sm text-midnight-400">
              {completedCount > 0 && `${completedCount} completed`}
              {completedCount > 0 && pendingCount > 0 && ' • '}
              {pendingCount > 0 && `${pendingCount} pending`}
            </div>
            
            <div className="flex gap-3">
              {completedCount > 0 && (
                <button onClick={downloadAll} className="btn-secondary">
                  Download All ({completedCount})
                </button>
              )}
              <button
                onClick={processAll}
                disabled={isProcessing || videos.filter(v => v.status === 'pending').length === 0 || !selectedVoice}
                className="btn-primary"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Play size={16} className="mr-2" />
                    Process All
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

