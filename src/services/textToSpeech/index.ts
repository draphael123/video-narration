import { ITextToSpeechService, TTSProvider, VoiceOption, VoiceAccent } from '@/types';
import { ElevenLabsService } from './elevenlabs';
import { PlayHTService } from './playht';
import { AmazonPollyService } from './amazon-polly';
import { GoogleTTSService } from './google-tts';
import { AzureTTSService } from './azure-tts';

export function createTextToSpeechService(provider?: TTSProvider): ITextToSpeechService {
  const selectedProvider = provider || (process.env.TTS_PROVIDER as TTSProvider) || 'elevenlabs';
  
  switch (selectedProvider) {
    case 'elevenlabs':
      return new ElevenLabsService();
    case 'playht':
      return new PlayHTService();
    case 'amazon':
      return new AmazonPollyService();
    case 'google':
      return new GoogleTTSService();
    case 'azure':
      return new AzureTTSService();
    default:
      console.warn(`Unknown TTS provider: ${selectedProvider}, falling back to ElevenLabs`);
      return new ElevenLabsService();
  }
}

// Default voices available across providers (used as fallback)
export const DEFAULT_VOICES: VoiceOption[] = [
  {
    id: 'american-male-1',
    name: 'James',
    accent: 'american',
    gender: 'male',
    provider: 'elevenlabs',
    description: 'Clear American accent, professional tone',
  },
  {
    id: 'american-female-1',
    name: 'Sarah',
    accent: 'american',
    gender: 'female',
    provider: 'elevenlabs',
    description: 'Warm American accent, friendly tone',
  },
  {
    id: 'british-male-1',
    name: 'Oliver',
    accent: 'british',
    gender: 'male',
    provider: 'elevenlabs',
    description: 'Refined British accent, sophisticated tone',
  },
  {
    id: 'british-female-1',
    name: 'Emma',
    accent: 'british',
    gender: 'female',
    provider: 'elevenlabs',
    description: 'Elegant British accent, clear articulation',
  },
  {
    id: 'australian-male-1',
    name: 'Liam',
    accent: 'australian',
    gender: 'male',
    provider: 'elevenlabs',
    description: 'Friendly Australian accent, casual tone',
  },
  {
    id: 'australian-female-1',
    name: 'Charlotte',
    accent: 'australian',
    gender: 'female',
    provider: 'elevenlabs',
    description: 'Bright Australian accent, energetic tone',
  },
  {
    id: 'indian-male-1',
    name: 'Arjun',
    accent: 'indian',
    gender: 'male',
    provider: 'elevenlabs',
    description: 'Clear Indian English accent, professional tone',
  },
  {
    id: 'indian-female-1',
    name: 'Priya',
    accent: 'indian',
    gender: 'female',
    provider: 'elevenlabs',
    description: 'Melodic Indian English accent, warm tone',
  },
  {
    id: 'filipino-male-1',
    name: 'Miguel',
    accent: 'filipino',
    gender: 'male',
    provider: 'elevenlabs',
    description: 'Filipino English accent, friendly tone',
  },
  {
    id: 'filipino-female-1',
    name: 'Maria',
    accent: 'filipino',
    gender: 'female',
    provider: 'elevenlabs',
    description: 'Filipino English accent, cheerful tone',
  },
];

export { ElevenLabsService, PlayHTService, AmazonPollyService, GoogleTTSService, AzureTTSService };
export type { ITextToSpeechService, VoiceOption, VoiceAccent };

