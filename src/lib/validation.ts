import { z } from 'zod';

// ============================================================================
// Common Validators
// ============================================================================

// Safe ID pattern - alphanumeric with dashes and underscores only
const safeIdPattern = /^[\w-]+$/;

export const videoIdSchema = z
  .string()
  .min(1, 'Video ID is required')
  .max(100, 'Video ID is too long')
  .regex(safeIdPattern, 'Invalid video ID format');

export const jobIdSchema = z
  .string()
  .min(1, 'Job ID is required')
  .max(100, 'Job ID is too long')
  .regex(safeIdPattern, 'Invalid job ID format');

export const voiceIdSchema = z
  .string()
  .min(1, 'Voice ID is required')
  .max(200, 'Voice ID is too long');

// ============================================================================
// URL Validators
// ============================================================================

const youtubeUrlPattern = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
const vimeoUrlPattern = /^(https?:\/\/)?(www\.)?vimeo\.com\/.+$/;
const directVideoPattern = /\.(mp4|mov|avi|webm|mkv)(\?.*)?$/i;

export const videoUrlSchema = z
  .string()
  .url('Invalid URL format')
  .max(2000, 'URL is too long')
  .refine(
    (url) => {
      try {
        const urlObj = new URL(url);
        return (
          youtubeUrlPattern.test(url) ||
          vimeoUrlPattern.test(url) ||
          directVideoPattern.test(urlObj.pathname)
        );
      } catch {
        return false;
      }
    },
    { message: 'URL must be a YouTube, Vimeo, or direct video link' }
  );

// ============================================================================
// Transcript Validators
// ============================================================================

export const transcriptSegmentSchema = z.object({
  id: z.string().min(1),
  startTime: z.number().min(0),
  endTime: z.number().min(0),
  text: z.string().max(10000, 'Segment text is too long'),
  confidence: z.number().min(0).max(1).optional(),
});

export const transcriptSchema = z.object({
  segments: z.array(transcriptSegmentSchema).min(1, 'Transcript must have at least one segment'),
  fullText: z.string().max(500000, 'Transcript is too long'),
  duration: z.number().min(0),
  language: z.string().optional(),
});

// ============================================================================
// Request Validators
// ============================================================================

export const uploadRequestSchema = z.object({
  filename: z.string().min(1).max(255),
  size: z.number().positive().max(500 * 1024 * 1024, 'File size exceeds 500MB limit'),
  type: z.string().regex(/^video\//, 'File must be a video'),
});

export const transcribeRequestSchema = z.object({
  videoId: videoIdSchema,
});

export const importUrlRequestSchema = z.object({
  url: videoUrlSchema,
});

export const generateDubRequestSchema = z.object({
  videoId: videoIdSchema,
  voiceId: voiceIdSchema,
  transcript: transcriptSchema,
  settings: z
    .object({
      speed: z.number().min(0.5).max(2.0).default(1.0),
      pitch: z.number().min(-20).max(20).default(0),
    })
    .optional(),
});

export const voicesQuerySchema = z.object({
  accent: z
    .enum([
      'american',
      'british',
      'australian',
      'filipino',
      'indian',
      'canadian',
      'irish',
      'scottish',
      'south-african',
    ])
    .optional(),
  gender: z.enum(['male', 'female', 'neutral']).optional(),
});

// ============================================================================
// Validation Helper
// ============================================================================

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; details?: z.ZodError['errors'] };

export function validate<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  const firstError = result.error.errors[0];
  return {
    success: false,
    error: firstError?.message || 'Validation failed',
    details: result.error.errors,
  };
}

// ============================================================================
// Sanitization Helpers
// ============================================================================

export function sanitizeFilename(filename: string): string {
  // Remove path traversal attempts and dangerous characters
  return filename
    .replace(/\.\./g, '')
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 255);
}

export function sanitizeText(text: string): string {
  // Remove control characters but preserve normal whitespace
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

