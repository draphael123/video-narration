import { ISpeechToTextService, Transcript, TranscriptSegment } from '@/types';
import { generateId } from '@/lib/utils';
import OpenAI from 'openai';
import * as fs from 'fs';

export class OpenAIWhisperService implements ISpeechToTextService {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.STT_API_KEY || process.env.OPENAI_API_KEY,
    });
  }

  async transcribe(audioPath: string): Promise<Transcript> {
    try {
      const audioFile = fs.createReadStream(audioPath);
      
      // Use Whisper API with verbose_json for timestamps
      const response = await this.client.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
        response_format: 'verbose_json',
        timestamp_granularities: ['segment'],
      });

      const segments: TranscriptSegment[] = (response as any).segments?.map((seg: any) => ({
        id: generateId(),
        startTime: seg.start,
        endTime: seg.end,
        text: seg.text.trim(),
        confidence: seg.confidence || undefined,
      })) || [];

      // If no segments returned, create a single segment
      if (segments.length === 0 && response.text) {
        segments.push({
          id: generateId(),
          startTime: 0,
          endTime: (response as any).duration || 0,
          text: response.text,
        });
      }

      return {
        segments,
        fullText: response.text,
        duration: (response as any).duration || segments[segments.length - 1]?.endTime || 0,
        language: (response as any).language,
      };
    } catch (error) {
      console.error('OpenAI Whisper transcription error:', error);
      throw new Error(`Transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  supportedFormats(): string[] {
    return ['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm'];
  }
}

