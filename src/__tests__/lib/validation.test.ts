import {
  validate,
  videoIdSchema,
  videoUrlSchema,
  transcriptSegmentSchema,
  transcriptSchema,
  transcribeRequestSchema,
  generateDubRequestSchema,
  sanitizeFilename,
  sanitizeText,
} from '@/lib/validation';

describe('videoIdSchema', () => {
  it('accepts valid video IDs', () => {
    expect(validate(videoIdSchema, '1234567890-abc123').success).toBe(true);
    expect(validate(videoIdSchema, 'video_id_123').success).toBe(true);
    expect(validate(videoIdSchema, 'simple-id').success).toBe(true);
  });

  it('rejects invalid video IDs', () => {
    expect(validate(videoIdSchema, '').success).toBe(false);
    expect(validate(videoIdSchema, '../../../etc/passwd').success).toBe(false);
    expect(validate(videoIdSchema, 'id with spaces').success).toBe(false);
    expect(validate(videoIdSchema, 'id<script>').success).toBe(false);
  });
});

describe('videoUrlSchema', () => {
  it('accepts valid video URLs', () => {
    expect(validate(videoUrlSchema, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ').success).toBe(true);
    expect(validate(videoUrlSchema, 'https://youtu.be/dQw4w9WgXcQ').success).toBe(true);
    expect(validate(videoUrlSchema, 'https://vimeo.com/123456').success).toBe(true);
    expect(validate(videoUrlSchema, 'https://example.com/video.mp4').success).toBe(true);
  });

  it('rejects invalid URLs', () => {
    expect(validate(videoUrlSchema, 'not-a-url').success).toBe(false);
    expect(validate(videoUrlSchema, 'https://example.com').success).toBe(false);
    expect(validate(videoUrlSchema, 'https://example.com/file.txt').success).toBe(false);
    expect(validate(videoUrlSchema, 'ftp://example.com/video.mp4').success).toBe(false);
  });
});

describe('transcriptSegmentSchema', () => {
  it('accepts valid segments', () => {
    const segment = {
      id: '1',
      startTime: 0,
      endTime: 5,
      text: 'Hello world',
    };
    expect(validate(transcriptSegmentSchema, segment).success).toBe(true);
  });

  it('accepts segments with confidence', () => {
    const segment = {
      id: '1',
      startTime: 0,
      endTime: 5,
      text: 'Hello world',
      confidence: 0.95,
    };
    expect(validate(transcriptSegmentSchema, segment).success).toBe(true);
  });

  it('rejects invalid segments', () => {
    expect(validate(transcriptSegmentSchema, {}).success).toBe(false);
    expect(validate(transcriptSegmentSchema, { id: '1' }).success).toBe(false);
    expect(validate(transcriptSegmentSchema, {
      id: '1',
      startTime: -1, // negative time
      endTime: 5,
      text: 'test',
    }).success).toBe(false);
  });
});

describe('transcriptSchema', () => {
  it('accepts valid transcripts', () => {
    const transcript = {
      segments: [{
        id: '1',
        startTime: 0,
        endTime: 5,
        text: 'Hello',
      }],
      fullText: 'Hello',
      duration: 5,
    };
    expect(validate(transcriptSchema, transcript).success).toBe(true);
  });

  it('rejects empty transcripts', () => {
    const transcript = {
      segments: [],
      fullText: '',
      duration: 0,
    };
    expect(validate(transcriptSchema, transcript).success).toBe(false);
  });
});

describe('generateDubRequestSchema', () => {
  it('accepts valid requests', () => {
    const request = {
      videoId: 'video-123',
      voiceId: 'voice-456',
      transcript: {
        segments: [{
          id: '1',
          startTime: 0,
          endTime: 5,
          text: 'Hello',
        }],
        fullText: 'Hello',
        duration: 5,
      },
    };
    expect(validate(generateDubRequestSchema, request).success).toBe(true);
  });

  it('accepts requests with settings', () => {
    const request = {
      videoId: 'video-123',
      voiceId: 'voice-456',
      transcript: {
        segments: [{
          id: '1',
          startTime: 0,
          endTime: 5,
          text: 'Hello',
        }],
        fullText: 'Hello',
        duration: 5,
      },
      settings: {
        speed: 1.5,
        pitch: 5,
      },
    };
    expect(validate(generateDubRequestSchema, request).success).toBe(true);
  });

  it('rejects invalid speed/pitch', () => {
    const request = {
      videoId: 'video-123',
      voiceId: 'voice-456',
      transcript: {
        segments: [{
          id: '1',
          startTime: 0,
          endTime: 5,
          text: 'Hello',
        }],
        fullText: 'Hello',
        duration: 5,
      },
      settings: {
        speed: 5.0, // too fast
        pitch: 0,
      },
    };
    expect(validate(generateDubRequestSchema, request).success).toBe(false);
  });
});

describe('sanitizeFilename', () => {
  it('removes path traversal attempts', () => {
    expect(sanitizeFilename('../../../etc/passwd')).toBe('etc_passwd');
    expect(sanitizeFilename('..\\..\\windows\\system32')).toBe('windows_system32');
  });

  it('removes dangerous characters', () => {
    expect(sanitizeFilename('file<script>.mp4')).toBe('file_script_.mp4');
    expect(sanitizeFilename('file:name.mp4')).toBe('file_name.mp4');
    expect(sanitizeFilename('file|name.mp4')).toBe('file_name.mp4');
  });

  it('limits filename length', () => {
    const longName = 'a'.repeat(300) + '.mp4';
    expect(sanitizeFilename(longName).length).toBeLessThanOrEqual(255);
  });

  it('preserves valid filenames', () => {
    expect(sanitizeFilename('my-video_2024.mp4')).toBe('my-video_2024.mp4');
    expect(sanitizeFilename('video.mp4')).toBe('video.mp4');
  });
});

describe('sanitizeText', () => {
  it('removes control characters', () => {
    expect(sanitizeText('Hello\x00World')).toBe('HelloWorld');
    expect(sanitizeText('Test\x1FText')).toBe('TestText');
  });

  it('preserves normal whitespace', () => {
    expect(sanitizeText('Hello World')).toBe('Hello World');
    expect(sanitizeText('Line1\nLine2')).toBe('Line1\nLine2');
    expect(sanitizeText('Tab\there')).toBe('Tab\there');
  });

  it('preserves normal text', () => {
    expect(sanitizeText('Hello, World! How are you?')).toBe('Hello, World! How are you?');
    expect(sanitizeText('Ümläuts and äccénts')).toBe('Ümläuts and äccénts');
  });
});

