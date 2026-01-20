import { IVideoProcessorService, VideoMetadata, AudioSegment } from '@/types';
import ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';
import * as fs from 'fs';
import { generateId } from '@/lib/utils';

/**
 * FFmpeg-based Video Processor Service
 * 
 * Handles video/audio manipulation using FFmpeg.
 * Make sure FFmpeg is installed on the system:
 * - Windows: Download from https://ffmpeg.org/download.html and add to PATH
 * - macOS: brew install ffmpeg
 * - Linux: apt-get install ffmpeg or equivalent
 */
export class FFmpegProcessor implements IVideoProcessorService {
  private tempDir: string;

  constructor() {
    this.tempDir = process.env.TEMP_STORAGE_PATH || './tmp';
    this.ensureTempDir();
  }

  private ensureTempDir(): void {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async extractAudio(videoPath: string, outputPath?: string): Promise<string> {
    const output = outputPath || path.join(this.tempDir, `audio-${generateId()}.mp3`);
    
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .noVideo()
        .audioCodec('libmp3lame')
        .audioFrequency(44100)
        .audioBitrate('192k')
        .output(output)
        .on('start', (cmd) => {
          console.log('FFmpeg extracting audio:', cmd);
        })
        .on('progress', (progress) => {
          console.log('Extraction progress:', progress.percent?.toFixed(1) + '%');
        })
        .on('end', () => {
          console.log('Audio extraction complete:', output);
          resolve(output);
        })
        .on('error', (err) => {
          console.error('Audio extraction error:', err);
          reject(new Error(`Audio extraction failed: ${err.message}`));
        })
        .run();
    });
  }

  async replaceAudio(videoPath: string, audioPath: string, outputPath?: string): Promise<string> {
    const output = outputPath || path.join(this.tempDir, `dubbed-${generateId()}.mp4`);
    
    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(videoPath)
        .input(audioPath)
        .outputOptions([
          '-c:v copy', // Copy video stream without re-encoding
          '-c:a aac', // Re-encode audio to AAC
          '-map 0:v:0', // Use video from first input
          '-map 1:a:0', // Use audio from second input
          '-shortest', // Finish when shortest stream ends
        ])
        .output(output)
        .on('start', (cmd) => {
          console.log('FFmpeg replacing audio:', cmd);
        })
        .on('progress', (progress) => {
          console.log('Replace progress:', progress.percent?.toFixed(1) + '%');
        })
        .on('end', () => {
          console.log('Audio replacement complete:', output);
          resolve(output);
        })
        .on('error', (err) => {
          console.error('Audio replacement error:', err);
          reject(new Error(`Audio replacement failed: ${err.message}`));
        })
        .run();
    });
  }

  async getMetadata(videoPath: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          reject(new Error(`Failed to get video metadata: ${err.message}`));
          return;
        }

        const videoStream = metadata.streams.find(s => s.codec_type === 'video');
        const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
        
        const stats = fs.statSync(videoPath);
        
        resolve({
          id: generateId(),
          filename: path.basename(videoPath),
          originalName: path.basename(videoPath),
          mimeType: this.getMimeType(videoPath),
          size: stats.size,
          duration: metadata.format.duration || 0,
          width: videoStream?.width,
          height: videoStream?.height,
          fps: videoStream?.r_frame_rate ? this.parseFps(videoStream.r_frame_rate) : undefined,
          createdAt: new Date(),
        });
      });
    });
  }

  async mergeAudioSegments(segments: AudioSegment[], outputPath?: string): Promise<string> {
    const output = outputPath || path.join(this.tempDir, `merged-${generateId()}.mp3`);
    
    // Create a complex filter for merging audio segments with timing
    const filterInputs: string[] = [];
    const filterComplex: string[] = [];
    
    // First, create silent base track
    const totalDuration = Math.max(...segments.map(s => s.startTime + s.duration));
    
    return new Promise((resolve, reject) => {
      let command = ffmpeg();
      
      // Add null source for silent base
      command = command.input(`anullsrc=channel_layout=stereo:sample_rate=44100`)
        .inputOptions(['-f', 'lavfi', '-t', totalDuration.toString()]);
      
      // Add each audio segment
      segments.forEach((segment, index) => {
        command = command.input(segment.path);
      });
      
      // Build complex filter
      let filterStr = '[0:a]';
      segments.forEach((segment, index) => {
        const inputIndex = index + 1;
        const delay = Math.floor(segment.startTime * 1000); // Convert to milliseconds
        filterStr += `[${inputIndex}:a]adelay=${delay}|${delay}[a${index}];[a${index}]`;
      });
      filterStr += `amix=inputs=${segments.length + 1}:duration=longest[aout]`;
      
      command
        .complexFilter(filterStr, 'aout')
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .output(output)
        .on('start', (cmd) => {
          console.log('FFmpeg merging audio:', cmd);
        })
        .on('end', () => {
          console.log('Audio merge complete:', output);
          resolve(output);
        })
        .on('error', (err) => {
          console.error('Audio merge error:', err);
          reject(new Error(`Audio merge failed: ${err.message}`));
        })
        .run();
    });
  }

  async concatenateAudioFiles(audioPaths: string[], outputPath?: string): Promise<string> {
    const output = outputPath || path.join(this.tempDir, `concat-${generateId()}.mp3`);
    const listFile = path.join(this.tempDir, `concat-list-${generateId()}.txt`);
    
    // Create concat list file
    const listContent = audioPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'`).join('\n');
    fs.writeFileSync(listFile, listContent);
    
    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(listFile)
        .inputOptions(['-f', 'concat', '-safe', '0'])
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .output(output)
        .on('end', () => {
          fs.unlinkSync(listFile); // Clean up list file
          resolve(output);
        })
        .on('error', (err) => {
          fs.unlinkSync(listFile);
          reject(new Error(`Audio concatenation failed: ${err.message}`));
        })
        .run();
    });
  }

  async adjustAudioDuration(audioPath: string, targetDuration: number, outputPath?: string): Promise<string> {
    const output = outputPath || path.join(this.tempDir, `adjusted-${generateId()}.mp3`);
    
    // Get current duration
    const metadata = await this.getAudioDuration(audioPath);
    const currentDuration = metadata;
    
    // Calculate tempo adjustment
    const tempoRatio = currentDuration / targetDuration;
    
    return new Promise((resolve, reject) => {
      ffmpeg(audioPath)
        .audioFilters([
          `atempo=${Math.min(Math.max(tempoRatio, 0.5), 2.0)}`, // atempo range is 0.5 to 2.0
        ])
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .output(output)
        .on('end', () => {
          resolve(output);
        })
        .on('error', (err) => {
          reject(new Error(`Audio duration adjustment failed: ${err.message}`));
        })
        .run();
    });
  }

  private async getAudioDuration(audioPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(metadata.format.duration || 0);
      });
    });
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.webm': 'video/webm',
      '.mkv': 'video/x-matroska',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
    };
    return mimeTypes[ext] || 'application/octet-stream';
  }

  private parseFps(fpsString: string): number {
    const [num, den] = fpsString.split('/').map(Number);
    return den ? num / den : num;
  }

  async cleanup(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log('Cleaned up file:', filePath);
      }
    } catch (error) {
      console.warn('Failed to cleanup file:', filePath, error);
    }
  }

  async cleanupOldFiles(maxAgeMs: number = 3600000): Promise<void> {
    // Clean up files older than maxAge (default 1 hour)
    const now = Date.now();
    const files = fs.readdirSync(this.tempDir);
    
    for (const file of files) {
      const filePath = path.join(this.tempDir, file);
      const stats = fs.statSync(filePath);
      
      if (now - stats.mtimeMs > maxAgeMs) {
        await this.cleanup(filePath);
      }
    }
  }
}

