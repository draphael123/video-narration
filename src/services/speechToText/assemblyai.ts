import { ISpeechToTextService, Transcript, TranscriptSegment } from '@/types';
import { generateId } from '@/lib/utils';
import axios from 'axios';
import * as fs from 'fs';

/**
 * AssemblyAI Speech-to-Text Service
 * 
 * To use this service:
 * 1. Sign up at https://www.assemblyai.com/
 * 2. Get your API key from the dashboard
 * 3. Set STT_API_KEY to your AssemblyAI API key
 * 4. Set STT_PROVIDER=assemblyai in your environment
 * 
 * Documentation: https://www.assemblyai.com/docs
 */
export class AssemblyAIService implements ISpeechToTextService {
  private apiKey: string;
  private baseUrl = 'https://api.assemblyai.com/v2';

  constructor() {
    this.apiKey = process.env.STT_API_KEY || '';
    if (!this.apiKey) {
      console.warn('AssemblyAI API key not configured');
    }
  }

  async transcribe(audioPath: string): Promise<Transcript> {
    try {
      // Step 1: Upload the audio file
      const uploadUrl = await this.uploadFile(audioPath);
      
      // Step 2: Create transcription request
      const transcriptId = await this.createTranscription(uploadUrl);
      
      // Step 3: Poll for completion
      const result = await this.waitForCompletion(transcriptId);
      
      return this.parseResult(result);
    } catch (error) {
      console.error('AssemblyAI transcription error:', error);
      throw new Error(`Transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private async uploadFile(filePath: string): Promise<string> {
    const fileBuffer = fs.readFileSync(filePath);
    
    const response = await axios.post(`${this.baseUrl}/upload`, fileBuffer, {
      headers: {
        'authorization': this.apiKey,
        'content-type': 'application/octet-stream',
      },
    });
    
    return response.data.upload_url;
  }

  private async createTranscription(audioUrl: string): Promise<string> {
    const response = await axios.post(
      `${this.baseUrl}/transcript`,
      {
        audio_url: audioUrl,
        language_code: 'en',
      },
      {
        headers: {
          'authorization': this.apiKey,
          'content-type': 'application/json',
        },
      }
    );
    
    return response.data.id;
  }

  private async waitForCompletion(transcriptId: string): Promise<any> {
    const maxAttempts = 60;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const response = await axios.get(`${this.baseUrl}/transcript/${transcriptId}`, {
        headers: { 'authorization': this.apiKey },
      });
      
      const status = response.data.status;
      
      if (status === 'completed') {
        return response.data;
      } else if (status === 'error') {
        throw new Error(`Transcription failed: ${response.data.error}`);
      }
      
      // Wait 2 seconds before next poll
      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }
    
    throw new Error('Transcription timed out');
  }

  private parseResult(result: any): Transcript {
    const segments: TranscriptSegment[] = (result.words || []).reduce((acc: TranscriptSegment[], word: any, index: number, words: any[]) => {
      // Group words into segments (roughly by punctuation or every 10-15 words)
      const lastSegment = acc[acc.length - 1];
      
      if (!lastSegment || lastSegment.text.split(' ').length >= 12 || word.text.match(/[.!?]$/)) {
        acc.push({
          id: generateId(),
          startTime: word.start / 1000, // Convert ms to seconds
          endTime: word.end / 1000,
          text: word.text,
          confidence: word.confidence,
        });
      } else {
        lastSegment.endTime = word.end / 1000;
        lastSegment.text += ' ' + word.text;
        if (lastSegment.confidence && word.confidence) {
          lastSegment.confidence = (lastSegment.confidence + word.confidence) / 2;
        }
      }
      
      return acc;
    }, []);

    return {
      segments,
      fullText: result.text || '',
      duration: result.audio_duration || 0,
      language: result.language_code,
    };
  }

  supportedFormats(): string[] {
    return ['mp3', 'mp4', 'wav', 'm4a', 'webm', 'flac', 'ogg'];
  }
}

