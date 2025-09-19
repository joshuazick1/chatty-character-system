import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index';

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      apiVersion?: string;
    }
  }
}

/**
 * Rate limiting store (in-memory for development)
 * In production, use Redis or similar
 */
class RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number }>();

  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || now > record.resetTime) {
      // First request or window expired
      this.store.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }

    if (record.count >= maxRequests) {
      return false;
    }

    record.count++;
    return true;
  }

  getStore(): Map<string, { count: number; resetTime: number }> {
    return this.store;
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, record] of this.store.entries()) {
      if (now > record.resetTime) {
        this.store.delete(key);
      }
    }
  }

  reset(): void {
    this.store.clear();
  }
}

export const rateLimitStore = new RateLimitStore();

// Clean up expired entries every 5 minutes
let cleanupInterval: NodeJS.Timeout | null = null;

// Only start cleanup interval in non-test environments
if (process.env.NODE_ENV !== 'test') {
  cleanupInterval = setInterval(() => rateLimitStore.cleanup(), 5 * 60 * 1000);
}

// Export cleanup function for tests
export function cleanupRateLimitInterval(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

/**
 * Rate limiting middleware
 */
export function createRateLimitMiddleware(options: {
  windowMs?: number;
  maxRequests?: number;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
} = {}) {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    maxRequests = 100,
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
  } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.connection.remoteAddress || 'unknown';
    const isAllowed = rateLimitStore.isAllowed(key, maxRequests, windowMs);

    if (!isAllowed) {
      res.status(429).json({
        success: false,
        error: 'Too many requests, please try again later',
        retryAfter: Math.ceil(windowMs / 1000)
      });
      return;
    }

    // Add rate limit headers
    const record = rateLimitStore.getStore().get(key);
    if (record) {
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, maxRequests - record.count).toString(),
        'X-RateLimit-Reset': new Date(record.resetTime).toISOString(),
      });
    }

    next();
  };
}

/**
 * Security headers middleware
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By');

  // Add security headers
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });

  // Add HSTS in production
  if (config.environment === 'production') {
    res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}

/**
 * Request logging middleware
 */
export function requestLoggingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  // Log request
  console.log(`[${timestamp}] ${req.method} ${req.url} - IP: ${req.ip}`);

  // Log response
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const statusColor = statusCode >= 400 ? '\x1b[31m' : statusCode >= 300 ? '\x1b[33m' : '\x1b[32m';
    const resetColor = '\x1b[0m';

    console.log(`[${new Date().toISOString()}] ${statusColor}${req.method} ${req.url} ${statusCode}${resetColor} - ${duration}ms`);
  });

  next();
}

/**
 * IP whitelist middleware (optional)
 */
export function ipWhitelistMiddleware(allowedIPs: string[] = []) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (allowedIPs.length === 0) {
      return next();
    }

    const clientIP = req.ip || req.connection.remoteAddress || '';

    if (!allowedIPs.includes(clientIP)) {
      res.status(403).json({
        success: false,
        error: 'Access denied'
      });
      return;
    }

    next();
  };
}

/**
 * Session timeout middleware
 */
export function sessionTimeoutMiddleware(timeoutMinutes: number = 60) {
  return (req: Request, res: Response, next: NextFunction): void => {
    // Note: lastLogin tracking would need to be implemented in the user session
    // For now, this is a placeholder for session timeout functionality
    // In a production system, you'd track last activity per session

    next();
  };
}

/**
 * Input sanitization middleware
 */
export function inputSanitizationMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Sanitize query parameters
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === 'string') {
      req.query[key] = value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    }
  }

  // Sanitize body parameters
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }

  next();
}

function sanitizeObject(obj: any): void {
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      obj[key] = value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    } else if (typeof value === 'object' && value !== null) {
      sanitizeObject(value);
    }
  }
}

/**
 * API versioning middleware
 */
export function apiVersioningMiddleware(req: Request, res: Response, next: NextFunction): void {
  const version = req.headers['accept-version'] || req.headers['api-version'] || '1.0';
  req.apiVersion = version as string;

  // Add version to response headers
  res.set('API-Version', version as string);

  next();
}

/**
 * Health check middleware
 */
export function healthCheckMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.url === '/health' || req.url === '/api/health') {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: config.environment,
      uptime: process.uptime()
    });
    return;
  }

  next();
}