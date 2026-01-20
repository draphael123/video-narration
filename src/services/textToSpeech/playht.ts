import { ITextToSpeechService, VoiceOption, VoiceAccent } from '@/types';
import axios from 'axios';

/**
 * PlayHT Text-to-Speech Service
 * 
 * To use this service:
 * 1. Sign up at https://play.ht/
 * 2. Get your API key and User ID from the API Access page
 * 3. Set TTS_API_KEY to your API key
 * 4. Set PLAYHT_USER_ID to your user ID
 * 5. Set TTS_PROVIDER=playht in your environment
 * 
 * Documentation: https://docs.play.ht/reference/api-getting-started
 */
export class PlayHTService implements ITextToSpeechService {
  private apiKey: string;
  private userId: string;
  private baseUrl = 'https://api.play.ht/api/v2';

  constructor() {
    this.apiKey = process.env.TTS_API_KEY || '';
    this.userId = process.env.PLAYHT_USER_ID || '';
    
    if (!this.apiKey || !this.userId) {
      console.warn('PlayHT credentials not fully configured');
    }
  }

  async generateSpeech(text: string, voiceId: string): Promise<Buffer> {
    try {
      // Create TTS request
      const response = await axios.post(
        `${this.baseUrl}/tts`,
        {
          text,
          voice: voiceId,
          quality: 'high',
          output_format: 'mp3',
          speed: 1.0,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'X-User-ID': this.userId,
            'Content-Type': 'application/json',
            'Accept': 'audio/mpeg',
          },
          responseType: 'arraybuffer',
        }
      );

      return Buffer.from(response.data);
    } catch (error) {
      console.error('PlayHT TTS error:', error);
      throw new Error(`Speech generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async getVoices(): Promise<VoiceOption[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/voices`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'X-User-ID': this.userId,
        },
      });

      return response.data.map((voice: any) => this.mapVoice(voice));
    } catch (error) {
      console.error('Error fetching PlayHT voices:', error);
      return this.getDefaultVoices();
    }
  }

  async getVoicesByAccent(accent: VoiceAccent): Promise<VoiceOption[]> {
    const voices = await this.getVoices();
    return voices.filter(voice => voice.accent === accent);
  }

  private mapVoice(apiVoice: any): VoiceOption {
    const accentMap: Record<string, VoiceAccent> = {
      'en-US': 'american',
      'en-GB': 'british',
      'en-AU': 'australian',
      'en-IN': 'indian',
      'en-PH': 'filipino',
    };

    return {
      id: apiVoice.id,
      name: apiVoice.name,
      accent: accentMap[apiVoice.language] || 'american',
      gender: apiVoice.gender?.toLowerCase() || 'neutral',
      provider: 'playht',
      previewUrl: apiVoice.sample,
      description: apiVoice.style || apiVoice.name,
    };
  }

  private getDefaultVoices(): VoiceOption[] {
    return [
      {
        id: 's3://voice-cloning-zero-shot/d9ff78ba-d016-47f6-b0ef-dd630f59414e/female-cs/manifest.json',
        name: 'Jennifer',
        accent: 'american',
        gender: 'female',
        provider: 'playht',
        description: 'Natural American female voice',
      },
      {
        id: 's3://voice-cloning-zero-shot/65d6b3ff-57d6-48a8-8969-ce8cc7ed0227/original/manifest.json',
        name: 'Michael',
        accent: 'american',
        gender: 'male',
        provider: 'playht',
        description: 'Professional American male voice',
      },
      {
        id: 's3://voice-cloning-zero-shot/a59cb96d-bba8-4e24-81f2-e60b888a0275/original/manifest.json',
        name: 'Charlotte',
        accent: 'british',
        gender: 'female',
        provider: 'playht',
        description: 'Elegant British female voice',
      },
    ];
  }
}

