'use client';

import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Link, Film, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { cn, formatFileSize, isValidVideoUrl, SUPPORTED_VIDEO_EXTENSIONS } from '@/lib/utils';
import { VideoMetadata } from '@/types';

interface VideoUploaderProps {
  onVideoUploaded: (videoId: string, metadata: VideoMetadata) => void;
  disabled?: boolean;
}

type UploadMode = 'file' | 'url';
type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export function VideoUploader({ onVideoUploaded, disabled }: VideoUploaderProps) {
  const [mode, setMode] = useState<UploadMode>('file');
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState('');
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

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleFileUpload = async (file: File) => {
    setStatus('uploading');
    setError(null);
    setProgress(0);

    // Validate file type
    const isValid = SUPPORTED_VIDEO_EXTENSIONS.some(ext => 
      file.name.toLowerCase().endsWith(ext)
    );
    
    if (!isValid) {
      setStatus('error');
      setError(`Invalid file type. Supported: ${SUPPORTED_VIDEO_EXTENSIONS.join(', ')}`);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('video', file);

      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setProgress(100);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Upload failed');
      }

      setStatus('success');
      onVideoUploaded(data.videoId, data.metadata);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleUrlImport = async () => {
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    if (!isValidVideoUrl(url)) {
      setError('Invalid video URL. Supported: YouTube, Vimeo, or direct video links');
      return;
    }

    setStatus('uploading');
    setError(null);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 80));
      }, 500);

      const response = await fetch('/api/import-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      clearInterval(progressInterval);
      setProgress(100);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Import failed');
      }

      setStatus('success');
      onVideoUploaded(data.videoId, data.metadata);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Import failed');
    }
  };

  const reset = () => {
    setStatus('idle');
    setProgress(0);
    setError(null);
    setUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full">
      {/* Mode Toggle */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex rounded-xl bg-midnight-800/50 p-1">
          <button
            onClick={() => { setMode('file'); reset(); }}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all',
              mode === 'file'
                ? 'bg-accent-600 text-white shadow-lg'
                : 'text-midnight-300 hover:text-white'
            )}
            disabled={disabled || status === 'uploading'}
          >
            <Upload size={18} />
            Upload File
          </button>
          <button
            onClick={() => { setMode('url'); reset(); }}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all',
              mode === 'url'
                ? 'bg-accent-600 text-white shadow-lg'
                : 'text-midnight-300 hover:text-white'
            )}
            disabled={disabled || status === 'uploading'}
          >
            <Link size={18} />
            Import URL
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'file' ? (
          <motion.div
            key="file"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* File Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => status === 'idle' && fileInputRef.current?.click()}
              className={cn(
                'relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer',
                dragActive
                  ? 'border-accent-500 bg-accent-500/10'
                  : 'border-midnight-600 hover:border-midnight-500 bg-midnight-800/30',
                status === 'uploading' && 'pointer-events-none',
                status === 'success' && 'border-green-500 bg-green-500/10',
                status === 'error' && 'border-red-500 bg-red-500/10'
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={SUPPORTED_VIDEO_EXTENSIONS.join(',')}
                onChange={handleFileSelect}
                className="hidden"
                disabled={disabled || status !== 'idle'}
              />

              {status === 'idle' && (
                <>
                  <motion.div
                    animate={{ y: dragActive ? -5 : 0 }}
                    className="flex justify-center mb-4"
                  >
                    <div className="w-20 h-20 rounded-full bg-midnight-700 flex items-center justify-center">
                      <Film className="w-10 h-10 text-accent-500" />
                    </div>
                  </motion.div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Drop your video here
                  </h3>
                  <p className="text-midnight-400 mb-4">
                    or click to browse
                  </p>
                  <p className="text-sm text-midnight-500">
                    Supports: {SUPPORTED_VIDEO_EXTENSIONS.join(', ')} (max 500MB)
                  </p>
                </>
              )}

              {status === 'uploading' && (
                <div className="space-y-4">
                  <Loader2 className="w-12 h-12 text-accent-500 mx-auto animate-spin" />
                  <p className="text-white font-medium">Uploading...</p>
                  <div className="progress-bar max-w-xs mx-auto">
                    <motion.div
                      className="progress-bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-sm text-midnight-400">{progress}%</p>
                </div>
              )}

              {status === 'success' && (
                <div className="space-y-4">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
                  <p className="text-white font-medium">Upload Complete!</p>
                </div>
              )}

              {status === 'error' && (
                <div className="space-y-4">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
                  <p className="text-red-400 font-medium">{error}</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                    className="btn-secondary text-sm"
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="url"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {/* URL Input */}
            <div className="glass-card p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-midnight-700 flex items-center justify-center">
                  <Link className="w-6 h-6 text-accent-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Import from URL</h3>
                  <p className="text-sm text-midnight-400">YouTube, Vimeo, or direct video links</p>
                </div>
              </div>

              <div className="flex gap-3">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or direct .mp4 link"
                  className="input-field flex-1"
                  disabled={disabled || status === 'uploading'}
                />
                <button
                  onClick={handleUrlImport}
                  disabled={disabled || status === 'uploading' || !url.trim()}
                  className="btn-primary whitespace-nowrap flex items-center gap-2"
                >
                  {status === 'uploading' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    'Import'
                  )}
                </button>
              </div>

              {status === 'uploading' && (
                <div className="mt-4">
                  <div className="progress-bar">
                    <motion.div
                      className="progress-bar-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-sm text-midnight-400 mt-2 text-center">
                    Downloading video... {progress}%
                  </p>
                </div>
              )}

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 text-red-400 text-sm flex items-center gap-2"
                >
                  <AlertCircle size={16} />
                  {error}
                </motion.p>
              )}

              {status === 'success' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 flex items-center gap-2 text-green-400"
                >
                  <CheckCircle size={16} />
                  Video imported successfully!
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

