import { NextRequest, NextResponse } from 'next/server';
import { createTextToSpeechService } from '@/services/textToSpeech';
import { createVideoProcessorService } from '@/services/videoProcessor';
import { storage } from '@/lib/storage';
import { jobQueue } from '@/lib/queue';
import { GenerateDubRequest, GenerateDubResponse, ProcessingJob, TranscriptSegment } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Initialize the job processor
jobQueue.setProcessor(async (job: ProcessingJob, data) => {
  const { videoId, voiceId, videoPath } = data;
  const transcriptSegments = data.transcriptSegments as TranscriptSegment[];
  
  const ttsService = createTextToSpeechService();
  const videoProcessor = createVideoProcessorService();
  
  try {
    // Stage: Generating speech
    jobQueue.updateJob(job.id, { stage: 'generating_speech', progress: 20 });
    
    // Generate audio for each segment
    const audioSegmentPaths: string[] = [];
    const totalSegments = transcriptSegments.length;
    
    for (let i = 0; i < totalSegments; i++) {
      const segment = transcriptSegments[i];
      if (!segment) continue;
      
      // Update progress
      const segmentProgress = 20 + Math.floor((i / totalSegments) * 40);
      jobQueue.updateJob(job.id, { 
        progress: segmentProgress,
        estimatedTimeRemaining: Math.ceil((totalSegments - i) * 3), // Rough estimate: 3 seconds per segment
      });
      
      // Generate speech for segment
      console.log(`Generating speech for segment ${i + 1}/${totalSegments}`);
      const audioBuffer = await ttsService.generateSpeech(segment.text, voiceId);
      
      // Save segment audio
      const segmentPath = await storage.saveAudioSegment(audioBuffer, videoId, i);
      audioSegmentPaths.push(segmentPath);
    }
    
    // Stage: Syncing audio
    jobQueue.updateJob(job.id, { stage: 'syncing_audio', progress: 60 });
    
    // Create audio segments with timing
    const audioSegments = transcriptSegments.map((segment, i) => ({
      path: audioSegmentPaths[i] ?? '',
      startTime: segment.startTime,
      duration: segment.endTime - segment.startTime,
    })).filter(s => s.path !== '');
    
    // Merge audio segments with proper timing
    console.log('Merging audio segments...');
    const mergedAudioPath = await videoProcessor.mergeAudioSegments(
      audioSegments,
      storage.getAudioPath(`${videoId}-merged`, '.mp3')
    );
    
    // Stage: Encoding video
    jobQueue.updateJob(job.id, { stage: 'encoding_video', progress: 80 });
    
    // Replace original audio with dubbed audio
    console.log('Replacing video audio...');
    const outputPath = storage.getOutputPath(videoId, '.mp4');
    await videoProcessor.replaceAudio(videoPath, mergedAudioPath, outputPath);
    
    // Stage: Finalizing
    jobQueue.updateJob(job.id, { stage: 'finalizing', progress: 95 });
    
    // Cleanup intermediate files
    for (const segmentPath of audioSegmentPaths) {
      await storage.deleteFile(segmentPath);
    }
    await storage.deleteFile(mergedAudioPath);
    
    console.log('Dubbing complete:', outputPath);
    return outputPath;
    
  } catch (error) {
    console.error('Dubbing process error:', error);
    throw error;
  }
});

export async function POST(request: NextRequest): Promise<NextResponse<GenerateDubResponse>> {
  try {
    const body: GenerateDubRequest = await request.json();
    const { videoId, voiceId, transcript } = body;

    if (!videoId || !voiceId || !transcript) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: videoId, voiceId, transcript' },
        { status: 400 }
      );
    }

    if (!transcript.segments || transcript.segments.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Transcript has no segments' },
        { status: 400 }
      );
    }

    // Find the video file
    const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv'];
    let videoPath: string | null = null;
    
    for (const ext of videoExtensions) {
      const testPath = storage.getVideoPath(videoId, ext);
      if (storage.fileExists(testPath)) {
        videoPath = testPath;
        break;
      }
    }

    if (!videoPath) {
      return NextResponse.json(
        { success: false, error: 'Video not found' },
        { status: 404 }
      );
    }

    // Create job
    const job = jobQueue.createJob(videoId, voiceId, videoPath);
    jobQueue.updateJobData(job.id, { transcriptSegments: transcript.segments });

    console.log(`Created dubbing job ${job.id} for video ${videoId}`);

    return NextResponse.json({
      success: true,
      jobId: job.id,
    });
  } catch (error) {
    console.error('Generate dub error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to start dubbing' },
      { status: 500 }
    );
  }
}

