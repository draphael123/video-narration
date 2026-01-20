import { LRUCache } from 'lru-cache';
import { NextRequest, NextResponse } from 'next/server';

interface RateLimitOptions {
  interval: number; // Time window in milliseconds
  uniqueTokenPerInterval: number; // Max unique tokens per interval
  limit: number; // Max requests per token per interval
}

interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

// Create rate limiters with different configurations
const rateLimiters = new Map<string, LRUCache<string, number[]>>();

function getRateLimiter(options: RateLimitOptions): LRUCache<string, number[]> {
  const key = `${options.interval}-${options.uniqueTokenPerInterval}`;
  
  if (!rateLimiters.has(key)) {
    rateLimiters.set(
      key,
      new LRUCache({
        max: options.uniqueTokenPerInterval,
        ttl: options.interval,
      })
    );
  }
  
  return rateLimiters.get(key)!;
}

export function rateLimit(options: RateLimitOptions) {
  const { interval, limit } = options;
  const limiter = getRateLimiter(options);

  return {
    check: (token: string): RateLimitResult => {
      const now = Date.now();
      const windowStart = now - interval;
      
      // Get existing requests for this token
      const requests = limiter.get(token) || [];
      
      // Filter to only requests within the current window
      const recentRequests = requests.filter((time) => time > windowStart);
      
      const remaining = Math.max(0, limit - recentRequests.length);
      const reset = Math.ceil((windowStart + interval) / 1000);
      
      if (recentRequests.length >= limit) {
        return {
          success: false,
          limit,
          remaining: 0,
          reset,
        };
      }
      
      // Add current request
      recentRequests.push(now);
      limiter.set(token, recentRequests);
      
      return {
        success: true,
        limit,
        remaining: remaining - 1,
        reset,
      };
    },
  };
}

// Pre-configured rate limiters for different endpoints
export const rateLimiters_config = {
  // General API: 100 requests per minute
  general: rateLimit({
    interval: 60 * 1000,
    uniqueTokenPerInterval: 500,
    limit: 100,
  }),
  
  // Upload: 10 uploads per minute
  upload: rateLimit({
    interval: 60 * 1000,
    uniqueTokenPerInterval: 500,
    limit: 10,
  }),
  
  // Transcription: 5 per minute (expensive operation)
  transcribe: rateLimit({
    interval: 60 * 1000,
    uniqueTokenPerInterval: 500,
    limit: 5,
  }),
  
  // Dubbing: 3 per minute (very expensive operation)
  dubbing: rateLimit({
    interval: 60 * 1000,
    uniqueTokenPerInterval: 500,
    limit: 3,
  }),
  
  // Download: 20 per minute
  download: rateLimit({
    interval: 60 * 1000,
    uniqueTokenPerInterval: 500,
    limit: 20,
  }),
};

// Get client identifier from request
export function getClientToken(request: NextRequest): string {
  // Try to get real IP from various headers
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  
  if (realIp) {
    return realIp;
  }
  
  // Fallback to a default token (in development, IP might not be available)
  return 'anonymous';
}

// Middleware helper for API routes
export function withRateLimit(
  limiterType: keyof typeof rateLimiters_config = 'general'
) {
  return function rateLimitMiddleware(
    handler: (request: NextRequest, context?: any) => Promise<NextResponse>
  ) {
    return async function (request: NextRequest, context?: any): Promise<NextResponse> {
      const limiter = rateLimiters_config[limiterType];
      const token = getClientToken(request);
      const result = limiter.check(token);
      
      if (!result.success) {
        return NextResponse.json(
          {
            success: false,
            error: 'Too many requests. Please try again later.',
            retryAfter: result.reset - Math.floor(Date.now() / 1000),
          },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': result.limit.toString(),
              'X-RateLimit-Remaining': result.remaining.toString(),
              'X-RateLimit-Reset': result.reset.toString(),
              'Retry-After': (result.reset - Math.floor(Date.now() / 1000)).toString(),
            },
          }
        );
      }
      
      // Call the actual handler
      const response = await handler(request, context);
      
      // Add rate limit headers to response
      response.headers.set('X-RateLimit-Limit', result.limit.toString());
      response.headers.set('X-RateLimit-Remaining', result.remaining.toString());
      response.headers.set('X-RateLimit-Reset', result.reset.toString());
      
      return response;
    };
  };
}

