import { ISpeechToTextService, STTProvider, Transcript } from '@/types';
import { OpenAIWhisperService } from './openai-whisper';
import { GoogleSpeechService } from './google-speech';
import { AssemblyAIService } from './assemblyai';

export function createSpeechToTextService(provider?: STTProvider): ISpeechToTextService {
  const selectedProvider = provider || (process.env.STT_PROVIDER as STTProvider) || 'openai';
  
  switch (selectedProvider) {
    case 'openai':
      return new OpenAIWhisperService();
    case 'google':
      return new GoogleSpeechService();
    case 'assemblyai':
      return new AssemblyAIService();
    default:
      console.warn(`Unknown STT provider: ${selectedProvider}, falling back to OpenAI Whisper`);
      return new OpenAIWhisperService();
  }
}

export { OpenAIWhisperService, GoogleSpeechService, AssemblyAIService };
export type { ISpeechToTextService, Transcript };

