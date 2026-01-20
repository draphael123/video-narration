import { NextRequest, NextResponse } from 'next/server';
import { createSpeechToTextService } from '@/services/speechToText';
import { createVideoProcessorService } from '@/services/videoProcessor';
import { storage } from '@/lib/storage';
import { TranscribeRequest, TranscribeResponse } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<NextResponse<TranscribeResponse>> {
  try {
    const body: TranscribeRequest = await request.json();
    const { videoId } = body;

    if (!videoId) {
      return NextResponse.json(
        { success: false, error: 'No video ID provided' },
        { status: 400 }
      );
    }

    // Find the video file
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    let videoPath: string | null = null;
    
    for (const ext of videoExtensions) {
      const path = storage.getVideoPath(videoId, ext);
      if (storage.fileExists(path)) {
        videoPath = path;
        break;
      }
    }

    if (!videoPath) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      );
    }

    // Extract audio from video
    console.log('Extracting audio from video:', videoPath);
    const videoProcessor = createVideoProcessorService();
    const audioPath = await videoProcessor.extractAudio(videoPath, storage.getAudioPath(videoId, '.mp3'));

    // Transcribe audio
    console.log('Transcribing audio:', audioPath);
    const sttService = createSpeechToTextService();
    const transcript = await sttService.transcribe(audioPath);

    console.log(`Transcription complete: ${transcript.segments.length} segments, ${transcript.fullText.length} characters`);

    return NextResponse.json({
      success: true,
      transcript,
    });
  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Transcription failed' },
      { status: 500 }
    );
  }
}

