import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import * as fs from 'fs';
import * as path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

    // Find the output file
    const outputPath = storage.getOutputPath(videoId, '.mp4');
    
    if (!storage.fileExists(outputPath)) {
      return NextResponse.json(
        { success: false, error: 'Dubbed video not found' },
        { status: 404 }
      );
    }

    // Get file info
    const stats = fs.statSync(outputPath);
    const filename = `dubbed-video-${videoId}.mp4`;

    // Read file into buffer (for small files)
    // For large files, you'd want to use streaming
    const fileBuffer = fs.readFileSync(outputPath);

    // Return file as response
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': stats.size.toString(),
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Download failed' },
      { status: 500 }
    );
  }
}

// Stream endpoint for preview
export async function HEAD(
  request: NextRequest,
  { params }: { params: { videoId: string } }
): Promise<NextResponse> {
  try {
    const { videoId } = params;
    const outputPath = storage.getOutputPath(videoId, '.mp4');
    
    if (!storage.fileExists(outputPath)) {
      return new NextResponse(null, { status: 404 });
    }

    const stats = fs.statSync(outputPath);

    return new NextResponse(null, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': stats.size.toString(),
        'Accept-Ranges': 'bytes',
      },
    });
  } catch (error) {
    return new NextResponse(null, { status: 500 });
  }
}

