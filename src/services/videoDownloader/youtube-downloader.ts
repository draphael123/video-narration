import { IVideoDownloadService, VideoMetadata } from '@/types';
import { generateId } from '@/lib/utils';
import * as path from 'path';
import * as fs from 'fs';

/**
 * YouTube Video Download Service
 * 
 * Note: YouTube downloading may be subject to terms of service.
 * Consider using this only for content you have rights to download.
 * 
 * Set YOUTUBE_DOWNLOAD_ENABLED=true in environment to enable.
 */
export class YouTubeDownloader implements IVideoDownloadService {
  private tempDir: string;
  private enabled: boolean;

  constructor() {
    this.tempDir = process.env.TEMP_STORAGE_PATH || './tmp';
    this.enabled = process.env.YOUTUBE_DOWNLOAD_ENABLED === 'true';
    this.ensureTempDir();
  }

  private ensureTempDir(): void {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  isSupported(url: string): boolean {
    if (!this.enabled) {
      return false;
    }
    
    try {
      const urlObj = new URL(url);
      return urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be');
    } catch {
      return false;
    }
  }

  async getVideoInfo(url: string): Promise<Partial<VideoMetadata>> {
    if (!this.enabled) {
      throw new Error('YouTube download is disabled');
    }

    try {
      // Dynamic import to handle environments where ytdl-core may not work
      const ytdl = await import('ytdl-core');
      
      const info = await ytdl.default.getInfo(url);
      
      return {
        originalName: info.videoDetails.title,
        duration: parseInt(info.videoDetails.lengthSeconds, 10),
        width: parseInt(info.videoDetails.thumbnails[0]?.width as any) || undefined,
        height: parseInt(info.videoDetails.thumbnails[0]?.height as any) || undefined,
      };
    } catch (error) {
      console.error('Failed to get YouTube video info:', error);
      throw new Error(`Failed to get video info: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async download(url: string, outputPath?: string): Promise<VideoMetadata> {
    if (!this.enabled) {
      throw new Error('YouTube download is disabled. Set YOUTUBE_DOWNLOAD_ENABLED=true to enable.');
    }

    const videoId = generateId();
    const output = outputPath || path.join(this.tempDir, `youtube-${videoId}.mp4`);

    try {
      const ytdl = await import('ytdl-core');
      
      const info = await ytdl.default.getInfo(url);
      
      // Get the best format with both video and audio
      const format = ytdl.default.chooseFormat(info.formats, {
        quality: 'highest',
        filter: 'audioandvideo',
      });

      if (!format) {
        throw new Error('No suitable format found');
      }

      // Download the video
      await new Promise<void>((resolve, reject) => {
        const writeStream = fs.createWriteStream(output);
        
        ytdl.default(url, { format })
          .pipe(writeStream)
          .on('finish', () => resolve())
          .on('error', reject);
      });

      const stats = fs.statSync(output);

      return {
        id: videoId,
        filename: path.basename(output),
        originalName: info.videoDetails.title,
        mimeType: 'video/mp4',
        size: stats.size,
        duration: parseInt(info.videoDetails.lengthSeconds, 10),
        createdAt: new Date(),
      };
    } catch (error) {
      // Clean up partial download
      if (fs.existsSync(output)) {
        fs.unlinkSync(output);
      }
      
      console.error('YouTube download error:', error);
      throw new Error(`YouTube download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

