import { IVideoDownloadService, VideoMetadata } from '@/types';
import { YouTubeDownloader } from './youtube-downloader';
import { DirectDownloader } from './direct-downloader';
import { getVideoSourceType } from '@/lib/utils';

export function createVideoDownloadService(url: string): IVideoDownloadService {
  const sourceType = getVideoSourceType(url);
  
  switch (sourceType) {
    case 'youtube':
      return new YouTubeDownloader();
    case 'direct':
      return new DirectDownloader();
    case 'vimeo':
      // Vimeo requires special handling, fall back to direct for now
      return new DirectDownloader();
    default:
      return new DirectDownloader();
  }
}

export { YouTubeDownloader, DirectDownloader };
export type { IVideoDownloadService, VideoMetadata };

