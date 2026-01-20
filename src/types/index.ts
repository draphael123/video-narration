// Core type definitions for the Video Dubbing application

export interface TranscriptSegment {
  id: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  text: string;
  confidence?: number;
}

export interface Transcript {
  segments: TranscriptSegment[];
  fullText: string;
  duration: number;
  language?: string;
}

export interface VoiceOption {
  id: string;
  name: string;
  accent: VoiceAccent;
  gender: 'male' | 'female' | 'neutral';
  provider: TTSProvider;
  previewUrl?: string;
  description?: string;
}

export type VoiceAccent = 
  | 'american'
  | 'british'
  | 'australian'
  | 'filipino'
  | 'indian'
  | 'canadian'
  | 'irish'
  | 'scottish'
  | 'south-african';

export type STTProvider = 'openai' | 'google' | 'assemblyai' | 'azure';
export type TTSProvider = 'elevenlabs' | 'playht' | 'amazon' | 'google' | 'azure';

export interface VideoMetadata {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  duration: number;
  width?: number;
  height?: number;
  fps?: number;
  createdAt: Date;
}

export interface ProcessingJob {
  id: string;
  status: JobStatus;
  progress: number;
  stage: ProcessingStage;
  videoId: string;
  voiceId: string;
  transcript?: Transcript;
  outputPath?: string;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
  estimatedTimeRemaining?: number; // in seconds
}

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export type ProcessingStage = 
  | 'uploading'
  | 'extracting_audio'
  | 'transcribing'
  | 'generating_speech'
  | 'syncing_audio'
  | 'encoding_video'
  | 'finalizing'
  | 'complete';

export interface UploadResponse {
  success: boolean;
  videoId?: string;
  metadata?: VideoMetadata;
  error?: string;
}

export interface TranscribeResponse {
  success: boolean;
  transcript?: Transcript;
  error?: string;
}

export interface GenerateDubResponse {
  success: boolean;
  jobId?: string;
  error?: string;
}

export interface JobStatusResponse {
  success: boolean;
  job?: ProcessingJob;
  error?: string;
}

export interface DownloadResponse {
  success: boolean;
  downloadUrl?: string;
  error?: string;
}

// Service interfaces for abstraction
export interface ISpeechToTextService {
  transcribe(audioPath: string): Promise<Transcript>;
  supportedFormats(): string[];
}

export interface ITextToSpeechService {
  generateSpeech(text: string, voiceId: string): Promise<Buffer>;
  getVoices(): Promise<VoiceOption[]>;
  getVoicesByAccent(accent: VoiceAccent): Promise<VoiceOption[]>;
}

export interface IVideoDownloadService {
  download(url: string, outputPath?: string): Promise<VideoMetadata>;
  isSupported(url: string): boolean;
  getVideoInfo(url: string): Promise<Partial<VideoMetadata>>;
}

export interface IVideoProcessorService {
  extractAudio(videoPath: string, outputPath: string): Promise<string>;
  replaceAudio(videoPath: string, audioPath: string, outputPath: string): Promise<string>;
  getMetadata(videoPath: string): Promise<VideoMetadata>;
  mergeAudioSegments(segments: AudioSegment[], outputPath: string): Promise<string>;
}

export interface AudioSegment {
  path: string;
  startTime: number;
  duration: number;
}

// API Request/Response types
export interface TranscribeRequest {
  videoId: string;
}

export interface GenerateDubRequest {
  videoId: string;
  voiceId: string;
  transcript: Transcript;
}

export interface URLImportRequest {
  url: string;
}

