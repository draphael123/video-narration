import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatTimeRemaining(seconds: number): string {
  if (seconds < 60) {
    return `${Math.ceil(seconds)}s remaining`;
  }
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}m ${secs}s remaining`;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function isValidVideoUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    const validHosts = [
      'youtube.com',
      'www.youtube.com',
      'youtu.be',
      'vimeo.com',
      'www.vimeo.com',
    ];
    
    // Check for YouTube/Vimeo
    if (validHosts.some(host => urlObj.hostname.includes(host))) {
      return true;
    }
    
    // Check for direct video links
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    if (videoExtensions.some(ext => urlObj.pathname.toLowerCase().endsWith(ext))) {
      return true;
    }
    
    return false;
  } catch {
    return false;
  }
}

export function getVideoSourceType(url: string): 'youtube' | 'vimeo' | 'direct' | 'unknown' {
  try {
    const urlObj = new URL(url);
    
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
      return 'youtube';
    }
    
    if (urlObj.hostname.includes('vimeo.com')) {
      return 'vimeo';
    }
    
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    if (videoExtensions.some(ext => urlObj.pathname.toLowerCase().endsWith(ext))) {
      return 'direct';
    }
    
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export const SUPPORTED_VIDEO_FORMATS = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/webm',
  'video/x-matroska',
];

export const SUPPORTED_VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];

export function isValidVideoFile(file: File): boolean {
  return SUPPORTED_VIDEO_FORMATS.includes(file.type) ||
    SUPPORTED_VIDEO_EXTENSIONS.some(ext => file.name.toLowerCase().endsWith(ext));
}

