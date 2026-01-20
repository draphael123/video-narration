'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, ArrowRight, Loader2, Download, RefreshCw,
  Sparkles, Globe, Wand2, CheckCircle, Layers, Settings2
} from 'lucide-react';
import { 
  VideoUploader, VideoPreview, VoiceSelector, ProcessingStatus, 
  StepIndicator, Step, DraggableTranscript, SpeedPitchControl,
  BatchUploader, KeyboardShortcutsHelp, toast
} from '@/components';
import { VideoMetadata, Transcript, VoiceOption, TranscriptSegment } from '@/types';
import { cn, formatDuration } from '@/lib/utils';
import { useBeforeUnload, useDubbingProgress, useAppShortcuts } from '@/hooks';

type Mode = 'single' | 'batch';

export default function Home() {
  // Mode selection
  const [mode, setMode] = useState<Mode>('single');
  
  // State
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [completedSteps, setCompletedSteps] = useState<Step[]>([]);
  
  // Video state
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoMetadata, setVideoMetadata] = useState<VideoMetadata | null>(null);
  
  // Transcript state
  const [transcript, setTranscript] = useState<Transcript | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  
  // Voice state
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption | null>(null);
  // Segment-level voice selection (for future use)
  const [_segmentVoices, _setSegmentVoices] = useState<Record<string, string>>({});
  
  // Voice settings
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0);
  
  // Processing state
  const [jobId, setJobId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);
  const [outputReady, setOutputReady] = useState(false);
  
  // Video preview state
  const [currentVideoTime, setCurrentVideoTime] = useState(0);
  const [seekTo, setSeekTo] = useState<number | undefined>();

  // Progress persistence
  const { saveProgress, restoreProgress, clearProgress, hasValidProgress } = useDubbingProgress();

  // Check for saved progress on mount
  useEffect(() => {
    if (hasValidProgress()) {
      const saved = restoreProgress();
      if (saved && window.confirm('You have unsaved progress. Would you like to restore it?')) {
        setVideoId(saved.videoId);
        setVideoMetadata(saved.videoMetadata);
        setTranscript(saved.transcript);
        if (saved.selectedVoiceId) {
          // Voice will be set when voices load
        }
        setCurrentStep(saved.currentStep as Step);
        toast.success('Progress restored');
      } else {
        clearProgress();
      }
    }
  }, []);

  // Save progress on changes
  useEffect(() => {
    if (videoId && currentStep > 1) {
      saveProgress({
        videoId,
        videoMetadata,
        transcript,
        selectedVoiceId: selectedVoice?.id || null,
        currentStep,
      });
    }
  }, [videoId, videoMetadata, transcript, selectedVoice, currentStep, saveProgress]);

  // Warn before leaving during processing
  useBeforeUnload(
    isProcessing || (currentStep > 1 && currentStep < 5),
    'Your dubbing progress will be lost. Are you sure you want to leave?'
  );

  // Keyboard shortcuts
  useAppShortcuts({
    onNextStep: () => {
      if (currentStep < 5 && canProceed()) {
        handleNextStep();
      }
    },
    onPrevStep: () => {
      if (currentStep > 1) {
        setCurrentStep((currentStep - 1) as Step);
      }
    },
    enabled: !isProcessing,
  });

  const canProceed = () => {
    switch (currentStep) {
      case 1: return !!videoId;
      case 2: return !!transcript && !isTranscribing;
      case 3: return !!selectedVoice;
      case 4: return outputReady;
      default: return false;
    }
  };

  const handleNextStep = () => {
    if (currentStep === 2) {
      setCurrentStep(3);
    } else if (currentStep === 3) {
      startDubbing();
    }
  };

  // Handlers
  const handleVideoUploaded = useCallback((id: string, metadata: VideoMetadata) => {
    setVideoId(id);
    setVideoMetadata(metadata);
    completeStep(1);
    toast.success('Video uploaded successfully');
    startTranscription(id);
  }, []);

  const startTranscription = async (id: string) => {
    setIsTranscribing(true);
    setTranscribeError(null);
    setCurrentStep(2);

    try {
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: id }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Transcription failed');
      }

      setTranscript(data.transcript);
      completeStep(2);
      toast.success(`Transcribed ${data.transcript.segments.length} segments`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Transcription failed';
      setTranscribeError(message);
      toast.error(message);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleTranscriptChange = (segments: TranscriptSegment[]) => {
    if (transcript) {
      setTranscript({
        ...transcript,
        segments,
        fullText: segments.map(s => s.text).join(' '),
      });
    }
  };

  const handleSegmentVoiceChange = (segmentId: string, voiceId: string) => {
    _setSegmentVoices(prev => ({
      ...prev,
      [segmentId]: voiceId,
    }));
  };

  const startDubbing = async () => {
    if (!videoId || !selectedVoice || !transcript) return;

    setIsProcessing(true);
    setProcessError(null);
    setCurrentStep(4);

    try {
      const response = await fetch('/api/generate-dub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId,
          voiceId: selectedVoice.id,
          transcript,
          settings: { speed, pitch },
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to start dubbing');
      }

      setJobId(data.jobId);
      completeStep(3);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Processing failed';
      setProcessError(message);
      setIsProcessing(false);
      toast.error(message);
    }
  };

  const handleProcessingComplete = () => {
    setIsProcessing(false);
    setOutputReady(true);
    completeStep(4);
    setCurrentStep(5);
    clearProgress();
    toast.success('Your dubbed video is ready!');
  };

  const handleProcessingError = (error: string) => {
    setIsProcessing(false);
    setProcessError(error);
    toast.error(error);
  };

  const handleDownload = () => {
    if (videoId) {
      window.open(`/api/download/${videoId}`, '_blank');
      toast.success('Download started');
    }
  };

  const handleSegmentClick = (segment: { startTime: number }) => {
    setSeekTo(segment.startTime);
  };

  const completeStep = (step: Step) => {
    if (!completedSteps.includes(step)) {
      setCompletedSteps(prev => [...prev, step]);
    }
  };

  const reset = () => {
    setCurrentStep(1);
    setCompletedSteps([]);
    setVideoId(null);
    setVideoMetadata(null);
    setTranscript(null);
    setIsTranscribing(false);
    setTranscribeError(null);
    setSelectedVoice(null);
    _setSegmentVoices({});
    setSpeed(1.0);
    setPitch(0);
    setJobId(null);
    setIsProcessing(false);
    setProcessError(null);
    setOutputReady(false);
    clearProgress();
  };

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="text-center mb-12">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-500/10 border border-accent-500/20 mb-6"
          >
            <Sparkles className="w-4 h-4 text-accent-500" />
            <span className="text-sm text-accent-400">AI-Powered Video Dubbing</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-white mb-4"
          >
            Voice<span className="text-accent-500">Dub</span> Pro
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-midnight-400 max-w-2xl mx-auto"
          >
            Transform your videos with AI-powered voice dubbing. 
            Choose from multiple accents and voices worldwide.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-6 mt-6 text-sm text-midnight-500"
          >
            <span className="flex items-center gap-1">
              <Globe size={14} />
              9+ Accents
            </span>
            <span className="flex items-center gap-1">
              <Wand2 size={14} />
              AI Transcription
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle size={14} />
              High Quality
            </span>
          </motion.div>
        </header>

        {/* Mode Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="flex justify-center mb-6"
        >
          <div className="inline-flex rounded-xl bg-midnight-800/50 p-1">
            <button
              onClick={() => { setMode('single'); reset(); }}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all',
                mode === 'single'
                  ? 'bg-accent-600 text-white shadow-lg'
                  : 'text-midnight-300 hover:text-white'
              )}
            >
              <Wand2 size={16} />
              Single Video
            </button>
            <button
              onClick={() => { setMode('batch'); reset(); }}
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all',
                mode === 'batch'
                  ? 'bg-accent-600 text-white shadow-lg'
                  : 'text-midnight-300 hover:text-white'
              )}
            >
              <Layers size={16} />
              Batch Process
            </button>
          </div>
        </motion.div>

        {/* Main Content */}
        {mode === 'batch' ? (
          /* Batch Mode */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6 sm:p-8"
          >
            <BatchUploader
              selectedVoice={selectedVoice}
              onSelectVoice={() => {/* Could open voice selector modal */}}
              onProcessComplete={(videos) => {
                console.log('Batch complete:', videos);
              }}
            />
            
            {/* Inline Voice Selector for Batch */}
            <div className="mt-8 pt-8 border-t border-midnight-700">
              <h3 className="text-lg font-semibold text-white mb-4">Select Voice for All Videos</h3>
              <VoiceSelector
                selectedVoice={selectedVoice}
                onVoiceSelect={setSelectedVoice}
              />
            </div>
          </motion.div>
        ) : (
          /* Single Video Mode */
          <>
            {/* Step Indicator */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-8"
            >
              <StepIndicator currentStep={currentStep} completedSteps={completedSteps} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-card p-6 sm:p-8"
            >
              <AnimatePresence mode="wait">
                {/* Step 1: Upload */}
                {currentStep === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="text-center mb-8">
                      <h2 className="text-2xl font-semibold text-white mb-2">
                        Upload Your Video
                      </h2>
                      <p className="text-midnight-400">
                        Upload a video file or import from a URL
                      </p>
                    </div>

                    <VideoUploader onVideoUploaded={handleVideoUploaded} />
                  </motion.div>
                )}

                {/* Step 2: Transcript */}
                {currentStep === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="text-center mb-8">
                      <h2 className="text-2xl font-semibold text-white mb-2">
                        Review Transcript
                      </h2>
                      <p className="text-midnight-400">
                        Edit any transcription errors before dubbing. Drag to reorder segments.
                      </p>
                    </div>

                    <div className="grid lg:grid-cols-2 gap-6">
                      {/* Video Preview */}
                      {videoId && (
                        <div>
                          <VideoPreview
                            videoId={videoId}
                            metadata={videoMetadata || undefined}
                            onTimeUpdate={setCurrentVideoTime}
                            seekTo={seekTo}
                          />
                          {videoMetadata && (
                            <div className="mt-4 p-4 bg-midnight-800/50 rounded-xl">
                              <p className="text-sm text-midnight-400">
                                <span className="text-white font-medium">{videoMetadata.originalName}</span>
                                {videoMetadata.duration && (
                                  <span className="ml-2">• {formatDuration(videoMetadata.duration)}</span>
                                )}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Transcript */}
                      <div>
                        {isTranscribing ? (
                          <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-12 h-12 text-accent-500 animate-spin mb-4" />
                            <p className="text-white font-medium">Transcribing audio...</p>
                            <p className="text-sm text-midnight-400 mt-2">This may take a minute</p>
                          </div>
                        ) : transcribeError ? (
                          <div className="text-center py-12">
                            <p className="text-red-400 mb-4">{transcribeError}</p>
                            <button
                              onClick={() => videoId && startTranscription(videoId)}
                              className="btn-secondary"
                            >
                              <RefreshCw size={16} className="mr-2" />
                              Retry
                            </button>
                          </div>
                        ) : transcript ? (
                          <DraggableTranscript
                            segments={transcript.segments}
                            onSegmentsChange={handleTranscriptChange}
                            currentTime={currentVideoTime}
                            onSegmentClick={handleSegmentClick}
                            allowReorder={true}
                            allowDelete={transcript.segments.length > 1}
                          />
                        ) : null}
                      </div>
                    </div>

                    {/* Navigation */}
                    {transcript && !isTranscribing && (
                      <div className="flex justify-end mt-8">
                        <button
                          onClick={() => setCurrentStep(3)}
                          className="btn-primary flex items-center gap-2"
                        >
                          Select Voice
                          <ArrowRight size={18} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Step 3: Voice Selection */}
                {currentStep === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="text-center mb-8">
                      <h2 className="text-2xl font-semibold text-white mb-2">
                        Choose a Voice
                      </h2>
                      <p className="text-midnight-400">
                        Select the accent and voice for your dubbed video
                      </p>
                    </div>

                    <div className="grid lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2">
                        <VoiceSelector
                          selectedVoice={selectedVoice}
                          onVoiceSelect={setSelectedVoice}
                        />
                      </div>
                      
                      {/* Voice Settings Panel */}
                      <div className="space-y-6">
                        <div className="p-4 bg-midnight-800/50 rounded-xl">
                          <div className="flex items-center gap-2 mb-4">
                            <Settings2 size={18} className="text-midnight-400" />
                            <h3 className="text-lg font-medium text-white">Voice Settings</h3>
                          </div>
                          <SpeedPitchControl
                            speed={speed}
                            pitch={pitch}
                            onSpeedChange={setSpeed}
                            onPitchChange={setPitch}
                            onReset={() => { setSpeed(1.0); setPitch(0); }}
                          />
                        </div>
                        
                        {selectedVoice && (
                          <div className="p-4 bg-accent-500/10 border border-accent-500/20 rounded-xl">
                            <p className="text-sm text-accent-400 mb-1">Selected Voice</p>
                            <p className="text-lg font-medium text-white">{selectedVoice.name}</p>
                            <p className="text-sm text-midnight-400 capitalize">{selectedVoice.accent} • {selectedVoice.gender}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex justify-between mt-8">
                      <button
                        onClick={() => setCurrentStep(2)}
                        className="btn-secondary flex items-center gap-2"
                      >
                        <ArrowLeft size={18} />
                        Back
                      </button>
                      <button
                        onClick={startDubbing}
                        disabled={!selectedVoice}
                        className="btn-primary flex items-center gap-2"
                      >
                        Start Dubbing
                        <Wand2 size={18} />
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Step 4: Processing */}
                {currentStep === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    <div className="text-center mb-8">
                      <h2 className="text-2xl font-semibold text-white mb-2">
                        Creating Your Dubbed Video
                      </h2>
                      <p className="text-midnight-400">
                        Generating speech and syncing with video
                      </p>
                    </div>

                    {jobId ? (
                      <ProcessingStatus
                        jobId={jobId}
                        onComplete={handleProcessingComplete}
                        onError={handleProcessingError}
                      />
                    ) : processError ? (
                      <div className="text-center py-12">
                        <p className="text-red-400 mb-4">{processError}</p>
                        <button
                          onClick={() => setCurrentStep(3)}
                          className="btn-secondary"
                        >
                          Go Back
                        </button>
                      </div>
                    ) : null}
                  </motion.div>
                )}

                {/* Step 5: Download */}
                {currentStep === 5 && (
                  <motion.div
                    key="step-5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="text-center py-8"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                      className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-green-500/20 mb-6"
                    >
                      <CheckCircle className="w-12 h-12 text-green-500" />
                    </motion.div>

                    <h2 className="text-3xl font-semibold text-white mb-4">
                      Your Video is Ready!
                    </h2>
                    <p className="text-midnight-400 mb-8 max-w-md mx-auto">
                      Your video has been successfully dubbed with {selectedVoice?.name}&apos;s{' '}
                      {selectedVoice?.accent} accent.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                      <button
                        onClick={handleDownload}
                        className="btn-primary flex items-center gap-2 text-lg px-8 py-4"
                      >
                        <Download size={20} />
                        Download Video
                      </button>
                      <button
                        onClick={reset}
                        className="btn-secondary flex items-center gap-2"
                      >
                        <RefreshCw size={18} />
                        Create Another
                      </button>
                    </div>

                    {/* Summary */}
                    <div className="mt-12 p-6 bg-midnight-800/50 rounded-xl max-w-md mx-auto text-left">
                      <h3 className="text-sm font-medium text-midnight-400 mb-4">Summary</h3>
                      <dl className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <dt className="text-midnight-400">Original Video</dt>
                          <dd className="text-white truncate max-w-[200px]">{videoMetadata?.originalName}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-midnight-400">Duration</dt>
                          <dd className="text-white">
                            {videoMetadata?.duration ? formatDuration(videoMetadata.duration) : '-'}
                          </dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-midnight-400">Voice</dt>
                          <dd className="text-white">{selectedVoice?.name}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-midnight-400">Accent</dt>
                          <dd className="text-white capitalize">{selectedVoice?.accent}</dd>
                        </div>
                        {(speed !== 1.0 || pitch !== 0) && (
                          <div className="flex justify-between">
                            <dt className="text-midnight-400">Settings</dt>
                            <dd className="text-white">
                              {speed !== 1.0 && `${speed}x speed`}
                              {speed !== 1.0 && pitch !== 0 && ', '}
                              {pitch !== 0 && `${pitch > 0 ? '+' : ''}${pitch} pitch`}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-sm text-midnight-500">
          <p>
            VoiceDub Pro • Powered by AI • Built with Next.js
          </p>
        </footer>
      </div>

      {/* Keyboard Shortcuts Help */}
      <KeyboardShortcutsHelp />
    </main>
  );
}
