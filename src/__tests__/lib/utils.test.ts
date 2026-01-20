import {
  cn,
  formatDuration,
  formatFileSize,
  formatTimeRemaining,
  generateId,
  isValidVideoUrl,
  getVideoSourceType,
  isValidVideoFile,
  SUPPORTED_VIDEO_FORMATS,
  SUPPORTED_VIDEO_EXTENSIONS,
} from '@/lib/utils';

describe('cn (className utility)', () => {
  it('merges class names correctly', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('handles conditional classes', () => {
    expect(cn('foo', false && 'bar', 'baz')).toBe('foo baz');
  });

  it('merges Tailwind classes correctly', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });
});

describe('formatDuration', () => {
  it('formats seconds correctly', () => {
    expect(formatDuration(30)).toBe('0:30');
    expect(formatDuration(90)).toBe('1:30');
  });

  it('formats minutes correctly', () => {
    expect(formatDuration(300)).toBe('5:00');
    expect(formatDuration(3599)).toBe('59:59');
  });

  it('formats hours correctly', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  it('handles edge cases', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(1)).toBe('0:01');
  });
});

describe('formatFileSize', () => {
  it('formats bytes correctly', () => {
    expect(formatFileSize(0)).toBe('0 Bytes');
    expect(formatFileSize(500)).toBe('500 Bytes');
  });

  it('formats kilobytes correctly', () => {
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(2048)).toBe('2 KB');
  });

  it('formats megabytes correctly', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1 MB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5 MB');
  });

  it('formats gigabytes correctly', () => {
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
  });
});

describe('formatTimeRemaining', () => {
  it('formats seconds correctly', () => {
    expect(formatTimeRemaining(30)).toBe('30s remaining');
    expect(formatTimeRemaining(59)).toBe('59s remaining');
  });

  it('formats minutes and seconds correctly', () => {
    expect(formatTimeRemaining(90)).toBe('1m 30s remaining');
    expect(formatTimeRemaining(125)).toBe('2m 5s remaining');
  });
});

describe('generateId', () => {
  it('generates unique IDs', () => {
    const ids = new Set();
    for (let i = 0; i < 100; i++) {
      ids.add(generateId());
    }
    expect(ids.size).toBe(100);
  });

  it('generates IDs with expected format', () => {
    const id = generateId();
    expect(id).toMatch(/^\d+-[a-z0-9]+$/);
  });
});

describe('isValidVideoUrl', () => {
  it('validates YouTube URLs', () => {
    expect(isValidVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true);
    expect(isValidVideoUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true);
    expect(isValidVideoUrl('https://youtube.com/watch?v=test')).toBe(true);
  });

  it('validates Vimeo URLs', () => {
    expect(isValidVideoUrl('https://vimeo.com/123456789')).toBe(true);
    expect(isValidVideoUrl('https://www.vimeo.com/123456789')).toBe(true);
  });

  it('validates direct video URLs', () => {
    expect(isValidVideoUrl('https://example.com/video.mp4')).toBe(true);
    expect(isValidVideoUrl('https://example.com/video.webm')).toBe(true);
    expect(isValidVideoUrl('https://example.com/video.mov')).toBe(true);
  });

  it('rejects invalid URLs', () => {
    expect(isValidVideoUrl('not-a-url')).toBe(false);
    expect(isValidVideoUrl('https://example.com')).toBe(false);
    expect(isValidVideoUrl('https://example.com/file.txt')).toBe(false);
  });
});

describe('getVideoSourceType', () => {
  it('identifies YouTube URLs', () => {
    expect(getVideoSourceType('https://www.youtube.com/watch?v=test')).toBe('youtube');
    expect(getVideoSourceType('https://youtu.be/test')).toBe('youtube');
  });

  it('identifies Vimeo URLs', () => {
    expect(getVideoSourceType('https://vimeo.com/123456')).toBe('vimeo');
  });

  it('identifies direct video URLs', () => {
    expect(getVideoSourceType('https://example.com/video.mp4')).toBe('direct');
    expect(getVideoSourceType('https://example.com/video.webm')).toBe('direct');
  });

  it('returns unknown for other URLs', () => {
    expect(getVideoSourceType('https://example.com')).toBe('unknown');
    expect(getVideoSourceType('invalid')).toBe('unknown');
  });
});

describe('isValidVideoFile', () => {
  it('accepts valid video files', () => {
    const mp4File = new File([''], 'video.mp4', { type: 'video/mp4' });
    const movFile = new File([''], 'video.mov', { type: 'video/quicktime' });
    const webmFile = new File([''], 'video.webm', { type: 'video/webm' });
    
    expect(isValidVideoFile(mp4File)).toBe(true);
    expect(isValidVideoFile(movFile)).toBe(true);
    expect(isValidVideoFile(webmFile)).toBe(true);
  });

  it('rejects invalid files', () => {
    const textFile = new File([''], 'document.txt', { type: 'text/plain' });
    const imageFile = new File([''], 'image.jpg', { type: 'image/jpeg' });
    
    expect(isValidVideoFile(textFile)).toBe(false);
    expect(isValidVideoFile(imageFile)).toBe(false);
  });
});

