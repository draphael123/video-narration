import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import * as fs from 'fs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Serve original video for preview
export async function GET(
  request: NextRequest,
  { params }: { params: { videoId: string } }
): Promise<NextResponse> {
  try {
    const { videoId } = params;

    if (!videoId) {
      return NextResponse.json(
        { success: false, error: 'No video ID provided' },
        { status: 400 }
      );
    }

    // Find the video file
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    let videoPath: string | null = null;
    let mimeType = 'video/mp4';
    
    const mimeTypes: Record<string, string> = {
      '.mp4': 'video/mp4',
      '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo',
      '.webm': 'video/webm',
      '.mkv': 'video/x-matroska',
    };
    
    for (const ext of videoExtensions) {
      const testPath = storage.getVideoPath(videoId, ext);
      if (storage.fileExists(testPath)) {
        videoPath = testPath;
        mimeType = mimeTypes[ext] || 'video/mp4';
        break;
      }
    }

    if (!videoPath) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      );
    }

    const stats = fs.statSync(videoPath);
    const fileSize = stats.size;
    
    // Handle range requests for video seeking
    const range = request.headers.get('range');
    
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const startStr = parts[0] ?? '0';
      const start = parseInt(startStr, 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      
      if (start >= fileSize) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
          },
        });
      }
      
      const chunkSize = Math.min(end - start + 1, 1024 * 1024); // Max 1MB chunks
      const actualEnd = start + chunkSize - 1;
      
      const chunk = Buffer.alloc(chunkSize);
      const fd = fs.openSync(videoPath, 'r');
      fs.readSync(fd, chunk, 0, chunkSize, start);
      fs.closeSync(fd);
      
      return new NextResponse(chunk, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${actualEnd}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize.toString(),
          'Content-Type': mimeType,
        },
      });
    }

    // Full file request (for smaller files)
    const fileBuffer = fs.readFileSync(videoPath);
    
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': fileSize.toString(),
        'Accept-Ranges': 'bytes',
      },
    });
  } catch (error) {
    console.error('Video serve error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to serve video' },
      { status: 500 }
    );
  }
}

