import * as fs from 'fs';
import * as path from 'path';
import { generateId } from './utils';
import { VideoMetadata } from '@/types';

/**
 * Temporary file storage management
 * 
 * For production, consider:
 * - AWS S3 for scalable storage
 * - Google Cloud Storage
 * - Azure Blob Storage
 * - MinIO for self-hosted S3-compatible storage
 */

class StorageManager {
  private baseDir: string;
  private videosDir: string;
  private audioDir: string;
  private outputDir: string;

  constructor() {
    this.baseDir = process.env.TEMP_STORAGE_PATH || './tmp';
    this.videosDir = path.join(this.baseDir, 'videos');
    this.audioDir = path.join(this.baseDir, 'audio');
    this.outputDir = path.join(this.baseDir, 'output');
    
    this.ensureDirectories();
  }

  private ensureDirectories(): void {
    [this.baseDir, this.videosDir, this.audioDir, this.outputDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  getVideoPath(videoId: string, ext: string = '.mp4'): string {
    return path.join(this.videosDir, `${videoId}${ext}`);
  }

  getAudioPath(videoId: string, ext: string = '.mp3'): string {
    return path.join(this.audioDir, `${videoId}${ext}`);
  }

  getOutputPath(videoId: string, ext: string = '.mp4'): string {
    return path.join(this.outputDir, `${videoId}-dubbed${ext}`);
  }

  async saveVideo(buffer: Buffer, originalName: string): Promise<{ videoId: string; path: string; metadata: Partial<VideoMetadata> }> {
    const videoId = generateId();
    const ext = path.extname(originalName) || '.mp4';
    const filePath = this.getVideoPath(videoId, ext);
    
    fs.writeFileSync(filePath, buffer);
    
    const stats = fs.statSync(filePath);
    
    return {
      videoId,
      path: filePath,
      metadata: {
        id: videoId,
        filename: path.basename(filePath),
        originalName,
        size: stats.size,
        createdAt: new Date(),
      },
    };
  }

  async saveAudio(buffer: Buffer, audioId: string, ext: string = '.mp3'): Promise<string> {
    const filePath = this.getAudioPath(audioId, ext);
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

  async saveAudioSegment(buffer: Buffer, videoId: string, segmentIndex: number): Promise<string> {
    const segmentId = `${videoId}-segment-${segmentIndex}`;
    const filePath = path.join(this.audioDir, `${segmentId}.mp3`);
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

  fileExists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }

  getFileStream(filePath: string): fs.ReadStream {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    return fs.createReadStream(filePath);
  }

  getFileSize(filePath: string): number {
    if (!fs.existsSync(filePath)) {
      return 0;
    }
    return fs.statSync(filePath).size;
  }

  async deleteFile(filePath: string): Promise<void> {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  async deleteVideoFiles(videoId: string): Promise<void> {
    // Delete all files associated with a video
    const patterns = [
      this.getVideoPath(videoId, '*'),
      this.getAudioPath(videoId, '*'),
      this.getOutputPath(videoId, '*'),
    ];
    
    // Find and delete matching files
    const dirs = [this.videosDir, this.audioDir, this.outputDir];
    
    for (const dir of dirs) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        if (file.startsWith(videoId)) {
          await this.deleteFile(path.join(dir, file));
        }
      }
    }
  }

  async cleanupOldFiles(maxAgeMs: number = 3600000): Promise<number> {
    let cleaned = 0;
    const now = Date.now();
    const dirs = [this.videosDir, this.audioDir, this.outputDir];
    
    for (const dir of dirs) {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtimeMs > maxAgeMs) {
          fs.unlinkSync(filePath);
          cleaned++;
        }
      }
    }
    
    return cleaned;
  }

  getStorageStats(): { videosSize: number; audioSize: number; outputSize: number; totalFiles: number } {
    let videosSize = 0, audioSize = 0, outputSize = 0, totalFiles = 0;
    
    const calculateDirSize = (dir: string): number => {
      let size = 0;
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          size += fs.statSync(path.join(dir, file)).size;
          totalFiles++;
        }
      }
      return size;
    };
    
    videosSize = calculateDirSize(this.videosDir);
    audioSize = calculateDirSize(this.audioDir);
    outputSize = calculateDirSize(this.outputDir);
    
    return { videosSize, audioSize, outputSize, totalFiles };
  }
}

// Singleton instance
export const storage = new StorageManager();

