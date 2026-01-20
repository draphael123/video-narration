import { NextRequest, NextResponse } from 'next/server';
import { createTextToSpeechService, DEFAULT_VOICES } from '@/services/textToSpeech';
import { VoiceOption, VoiceAccent } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface VoicesResponse {
  success: boolean;
  voices?: VoiceOption[];
  error?: string;
}

export async function GET(request: NextRequest): Promise<NextResponse<VoicesResponse>> {
  try {
    const { searchParams } = new URL(request.url);
    const accent = searchParams.get('accent') as VoiceAccent | null;

    // Try to get voices from the configured TTS provider
    const ttsService = createTextToSpeechService();
    let voices: VoiceOption[];
    
    try {
      if (accent) {
        voices = await ttsService.getVoicesByAccent(accent);
      } else {
        voices = await ttsService.getVoices();
      }
    } catch (apiError) {
      console.warn('Could not fetch voices from TTS provider, using defaults:', apiError);
      voices = DEFAULT_VOICES;
      
      if (accent) {
        voices = voices.filter(v => v.accent === accent);
      }
    }

    // Sort voices by accent and name
    voices.sort((a, b) => {
      if (a.accent !== b.accent) {
        return a.accent.localeCompare(b.accent);
      }
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({
      success: true,
      voices,
    });
  } catch (error) {
    console.error('Error fetching voices:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch voices' },
      { status: 500 }
    );
  }
}

// Get available accent options
export async function OPTIONS(): Promise<NextResponse> {
  const accents: VoiceAccent[] = [
    'american',
    'british',
    'australian',
    'filipino',
    'indian',
    'canadian',
    'irish',
    'scottish',
    'south-african',
  ];

  return NextResponse.json({
    accents,
    description: 'Available voice accent options',
  });
}

