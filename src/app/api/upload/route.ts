import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { createVideoProcessorService } from '@/services/videoProcessor';
import { UploadResponse, VideoMetadata } from '@/types';
import { isValidVideoFile, SUPPORTED_VIDEO_EXTENSIONS } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Disable body parsing, we handle it manually for file uploads
export async function POST(request: NextRequest): Promise<NextResponse<UploadResponse>> {
  try {
    const formData = await request.formData();
    const file = formData.get('video') as File | null;
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No video file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    const isValidType = SUPPORTED_VIDEO_EXTENSIONS.some(ext => 
      file.name.toLowerCase().endsWith(ext)
    );
    
    if (!isValidType) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Invalid file type. Supported formats: ${SUPPORTED_VIDEO_EXTENSIONS.join(', ')}` 
        },
        { status: 400 }
      );
    }

    // Check file size
    const maxSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '500', 10);
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    
    if (file.size > maxSizeBytes) {
      return NextResponse.json(
        { success: false, error: `File too large. Maximum size is ${maxSizeMB}MB` },
        { status: 400 }
      );
    }

    // Convert file to buffer and save
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const { videoId, path: videoPath, metadata } = await storage.saveVideo(buffer, file.name);

    // Get full video metadata using FFmpeg
    const videoProcessor = createVideoProcessorService();
    let fullMetadata: VideoMetadata;
    
    try {
      fullMetadata = await videoProcessor.getMetadata(videoPath);
      fullMetadata.id = videoId;
      fullMetadata.originalName = file.name;
    } catch (metadataError) {
      console.warn('Could not get full metadata:', metadataError);
      fullMetadata = {
        id: videoId,
        filename: metadata.filename || '',
        originalName: file.name,
        mimeType: file.type || 'video/mp4',
        size: file.size,
        duration: 0,
        createdAt: new Date(),
      };
    }

    return NextResponse.json({
      success: true,
      videoId,
      metadata: fullMetadata,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    );
  }
}

