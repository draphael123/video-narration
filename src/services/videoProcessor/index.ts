import { IVideoProcessorService, VideoMetadata, AudioSegment } from '@/types';
import { FFmpegProcessor } from './ffmpeg-processor';

export function createVideoProcessorService(): IVideoProcessorService {
  return new FFmpegProcessor();
}

export { FFmpegProcessor };
export type { IVideoProcessorService, VideoMetadata, AudioSegment };

