import { IVideoDownloadService, VideoMetadata } from '@/types';
import { generateId } from '@/lib/utils';
import axios from 'axios';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Direct URL Video Download Service
 * 
 * Downloads videos from direct URLs (e.g., .mp4 files hosted on servers)
 */
export class DirectDownloader implements IVideoDownloadService {
  private tempDir: string;
  private maxFileSizeMB: number;

  constructor() {
    this.tempDir = process.env.TEMP_STORAGE_PATH || './tmp';
    this.maxFileSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '500', 10);
    this.ensureTempDir();
  }

  private ensureTempDir(): void {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  isSupported(url: string): boolean {
    try {
      const urlObj = new URL(url);
      const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
      return videoExtensions.some(ext => urlObj.pathname.toLowerCase().endsWith(ext));
    } catch {
      return false;
    }
  }

  async getVideoInfo(url: string): Promise<Partial<VideoMetadata>> {
    try {
      // Make a HEAD request to get content info
      const response = await axios.head(url, {
        timeout: 10000,
      });

      const contentLength = parseInt(response.headers['content-length'] || '0', 10);
      const contentType = response.headers['content-type'] || 'video/mp4';
      
      // Extract filename from URL
      const urlObj = new URL(url);
      const filename = path.basename(urlObj.pathname) || 'video.mp4';

      return {
        originalName: filename,
        mimeType: contentType,
        size: contentLength,
      };
    } catch (error) {
      console.error('Failed to get video info:', error);
      return {
        originalName: 'video.mp4',
        mimeType: 'video/mp4',
      };
    }
  }

  async download(url: string, outputPath?: string): Promise<VideoMetadata> {
    const videoId = generateId();
    
    // Get filename from URL or use default
    const urlObj = new URL(url);
    const urlFilename = path.basename(urlObj.pathname) || 'video.mp4';
    const ext = path.extname(urlFilename) || '.mp4';
    
    const output = outputPath || path.join(this.tempDir, `direct-${videoId}${ext}`);

    try {
      // First, check file size with HEAD request
      const headResponse = await axios.head(url, { timeout: 10000 });
      const contentLength = parseInt(headResponse.headers['content-length'] || '0', 10);
      
      if (contentLength > this.maxFileSizeMB * 1024 * 1024) {
        throw new Error(`File too large. Maximum allowed size is ${this.maxFileSizeMB}MB`);
      }

      // Download the file
      const response = await axios({
        method: 'GET',
        url: url,
        responseType: 'stream',
        timeout: 300000, // 5 minute timeout for large files
        maxContentLength: this.maxFileSizeMB * 1024 * 1024,
        onDownloadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            console.log(`Download progress: ${percent}%`);
          }
        },
      });

      // Write to file
      const writer = fs.createWriteStream(output);
      
      await new Promise<void>((resolve, reject) => {
        response.data.pipe(writer);
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      const stats = fs.statSync(output);

      return {
        id: videoId,
        filename: path.basename(output),
        originalName: urlFilename,
        mimeType: headResponse.headers['content-type'] || 'video/mp4',
        size: stats.size,
        duration: 0, // Will be updated when processing
        createdAt: new Date(),
      };
    } catch (error) {
      // Clean up partial download
      if (fs.existsSync(output)) {
        fs.unlinkSync(output);
      }
      
      console.error('Direct download error:', error);
      throw new Error(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

