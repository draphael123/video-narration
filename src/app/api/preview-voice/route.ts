import { NextRequest, NextResponse } from 'next/server';
import { createTextToSpeechService } from '@/services/textToSpeech';
import { validate, voiceIdSchema } from '@/lib/validation';
import { withRateLimit, rateLimiters_config, getClientToken } from '@/lib/rate-limit';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const previewRequestSchema = z.object({
  voiceId: voiceIdSchema,
  text: z.string().min(1).max(500),
});

async function handler(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    
    // Validate request
    const validation = validate(previewRequestSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const { voiceId, text } = validation.data;

    // Generate speech preview
    const ttsService = createTextToSpeechService();
    const audioBuffer = await ttsService.generateSpeech(text, voiceId);

    // Return audio as response
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length.toString(),
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
      },
    });
  } catch (error) {
    console.error('Voice preview error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Preview failed' },
      { status: 500 }
    );
  }
}

// Apply rate limiting
export const POST = withRateLimit('transcribe')(handler);

