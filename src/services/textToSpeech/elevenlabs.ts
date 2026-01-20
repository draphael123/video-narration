import { ITextToSpeechService, VoiceOption, VoiceAccent } from '@/types';
import axios from 'axios';

/**
 * ElevenLabs Text-to-Speech Service
 * 
 * To use this service:
 * 1. Sign up at https://elevenlabs.io/
 * 2. Get your API key from your profile settings
 * 3. Set TTS_API_KEY or ELEVENLABS_API_KEY to your API key
 * 4. Set TTS_PROVIDER=elevenlabs in your environment
 * 
 * Documentation: https://docs.elevenlabs.io/api-reference
 */
export class ElevenLabsService implements ITextToSpeechService {
  private apiKey: string;
  private baseUrl = 'https://api.elevenlabs.io/v1';

  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY || process.env.TTS_API_KEY || '';
    if (!this.apiKey) {
      console.warn('ElevenLabs API key not configured');
    }
  }

  async generateSpeech(text: string, voiceId: string): Promise<Buffer> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/text-to-speech/${voiceId}`,
        {
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true,
          },
        },
        {
          headers: {
            'xi-api-key': this.apiKey,
            'Content-Type': 'application/json',
            'Accept': 'audio/mpeg',
          },
          responseType: 'arraybuffer',
        }
      );

      return Buffer.from(response.data);
    } catch (error) {
      console.error('ElevenLabs TTS error:', error);
      throw new Error(`Speech generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getVoices(): Promise<VoiceOption[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/voices`, {
        headers: { 'xi-api-key': this.apiKey },
      });

      return response.data.voices.map((voice: any) => this.mapVoice(voice));
    } catch (error) {
      console.error('Error fetching ElevenLabs voices:', error);
      // Return default voices as fallback
      return this.getDefaultVoices();
    }
  }

  async getVoicesByAccent(accent: VoiceAccent): Promise<VoiceOption[]> {
    const voices = await this.getVoices();
    return voices.filter(voice => voice.accent === accent);
  }

  private mapVoice(apiVoice: any): VoiceOption {
    // Map ElevenLabs labels to our accent types
    const accentMap: Record<string, VoiceAccent> = {
      'american': 'american',
      'british': 'british',
      'australian': 'australian',
      'indian': 'indian',
      'filipino': 'filipino',
      'irish': 'irish',
      'scottish': 'scottish',
    };

    const labels = apiVoice.labels || {};
    const accent = accentMap[labels.accent?.toLowerCase()] || 'american';

    return {
      id: apiVoice.voice_id,
      name: apiVoice.name,
      accent,
      gender: labels.gender?.toLowerCase() || 'neutral',
      provider: 'elevenlabs',
      previewUrl: apiVoice.preview_url,
      description: apiVoice.description || labels.description,
    };
  }

  private getDefaultVoices(): VoiceOption[] {
    // ElevenLabs default voice IDs (these are actual ElevenLabs voice IDs)
    return [
      {
        id: '21m00Tcm4TlvDq8ikWAM',
        name: 'Rachel',
        accent: 'american',
        gender: 'female',
        provider: 'elevenlabs',
        description: 'Calm and professional American female voice',
      },
      {
        id: 'AZnzlk1XvdvUeBnXmlld',
        name: 'Domi',
        accent: 'american',
        gender: 'female',
        provider: 'elevenlabs',
        description: 'Strong and confident American female voice',
      },
      {
        id: 'EXAVITQu4vr4xnSDxMaL',
        name: 'Bella',
        accent: 'american',
        gender: 'female',
        provider: 'elevenlabs',
        description: 'Soft and gentle American female voice',
      },
      {
        id: 'ErXwobaYiN019PkySvjV',
        name: 'Antoni',
        accent: 'american',
        gender: 'male',
        provider: 'elevenlabs',
        description: 'Well-rounded American male voice',
      },
      {
        id: 'MF3mGyEYCl7XYWbV9V6O',
        name: 'Elli',
        accent: 'american',
        gender: 'female',
        provider: 'elevenlabs',
        description: 'Emotional and expressive American female voice',
      },
      {
        id: 'TxGEqnHWrfWFTfGW9XjX',
        name: 'Josh',
        accent: 'american',
        gender: 'male',
        provider: 'elevenlabs',
        description: 'Young and dynamic American male voice',
      },
      {
        id: 'VR6AewLTigWG4xSOukaG',
        name: 'Arnold',
        accent: 'american',
        gender: 'male',
        provider: 'elevenlabs',
        description: 'Crisp and authoritative American male voice',
      },
      {
        id: 'pNInz6obpgDQGcFmaJgB',
        name: 'Adam',
        accent: 'american',
        gender: 'male',
        provider: 'elevenlabs',
        description: 'Deep and resonant American male voice',
      },
      {
        id: 'yoZ06aMxZJJ28mfd3POQ',
        name: 'Sam',
        accent: 'american',
        gender: 'male',
        provider: 'elevenlabs',
        description: 'Raspy and characterful American male voice',
      },
      {
        id: 'jBpfuIE2acCO8z3wKNLl',
        name: 'Gigi',
        accent: 'british',
        gender: 'female',
        provider: 'elevenlabs',
        description: 'Soft and youthful British female voice',
      },
    ];
  }
}

