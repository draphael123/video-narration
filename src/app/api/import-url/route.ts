import { NextRequest, NextResponse } from 'next/server';
import { createVideoDownloadService } from '@/services/videoDownloader';
import { createVideoProcessorService } from '@/services/videoProcessor';
import { storage } from '@/lib/storage';
import { UploadResponse, URLImportRequest, VideoMetadata } from '@/types';
import { isValidVideoUrl, getVideoSourceType } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse<UploadResponse>> {
  try {
    const body: URLImportRequest = await request.json();
    const { url } = body;

    if (!url) {
      return NextResponse.json(
        { success: false, error: 'No URL provided' },
        { status: 400 }
      );
    }

    // Validate URL
    if (!isValidVideoUrl(url)) {
      return NextResponse.json(
        { success: false, error: 'Invalid video URL. Supported: YouTube, Vimeo, or direct video links (.mp4, .mov, etc.)' },
        { status: 400 }
      );
    }

    const sourceType = getVideoSourceType(url);
    
    // Check if YouTube is enabled
    if (sourceType === 'youtube' && process.env.YOUTUBE_DOWNLOAD_ENABLED !== 'true') {
      return NextResponse.json(
        { success: false, error: 'YouTube import is disabled on this server' },
        { status: 400 }
      );
    }

    // Get appropriate downloader
    const downloader = createVideoDownloadService(url);
    
    if (!downloader.isSupported(url)) {
      return NextResponse.json(
        { success: false, error: 'This URL type is not supported' },
        { status: 400 }
      );
    }

    // Download the video
    console.log(`Downloading video from ${sourceType}: ${url}`);
    const metadata = await downloader.download(url);

    // Get full metadata with FFmpeg
    const videoPath = storage.getVideoPath(metadata.id, '.mp4');
    const videoProcessor = createVideoProcessorService();
    
    let fullMetadata: VideoMetadata;
    try {
      fullMetadata = await videoProcessor.getMetadata(videoPath);
      fullMetadata.id = metadata.id;
      fullMetadata.originalName = metadata.originalName;
    } catch (metadataError) {
      console.warn('Could not get full metadata:', metadataError);
      fullMetadata = metadata;
    }

    return NextResponse.json({
      success: true,
      videoId: metadata.id,
      metadata: fullMetadata,
    });
  } catch (error) {
    console.error('URL import error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Import failed' },
      { status: 500 }
    );
  }
}

