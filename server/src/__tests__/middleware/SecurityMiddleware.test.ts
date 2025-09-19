import { Request, Response, NextFunction } from 'express';
import {
  createRateLimitMiddleware,
  securityHeadersMiddleware,
  requestLoggingMiddleware,
  ipWhitelistMiddleware,
  inputSanitizationMiddleware,
  apiVersioningMiddleware,
  healthCheckMiddleware,
  rateLimitStore,
  cleanupRateLimitInterval
} from '../../middleware/security';

// Mock config
jest.mock('../../config', () => ({
  config: {
    environment: 'development'
  }
}));

// Import after mocking
import { config } from '../../config';

describe('Security Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    // Reset rate limit store
    rateLimitStore.reset();

    mockRequest = {
      method: 'GET',
      url: '/api/test',
      headers: {},
      ip: '127.0.0.1',
      body: {},
      query: {}
    };

    const eventListeners: { [event: string]: Function[] } = {};

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      removeHeader: jest.fn(),
      setHeader: jest.fn(),
      get: jest.fn(),
      end: jest.fn(),
      on: jest.fn((event: string, listener: Function) => {
        if (!eventListeners[event]) {
          eventListeners[event] = [];
        }
        eventListeners[event].push(listener);
        return mockResponse;
      }) as any,
      emit: jest.fn((event: string) => {
        if (eventListeners[event]) {
          eventListeners[event].forEach(listener => listener());
        }
        return true;
      }) as any,
      statusCode: 200
    };

    mockNext = jest.fn() as jest.MockedFunction<NextFunction>;

    // Mock console methods
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    // Clean up rate limit interval to prevent open handles
    cleanupRateLimitInterval();
  });

  describe('createRateLimitMiddleware', () => {
    it('should allow requests within limit', () => {
      // Setup
      const middleware = createRateLimitMiddleware({
        windowMs: 60000, // 1 minute
        maxRequests: 5
      });

      // Execute multiple requests within limit
      for (let i = 0; i < 5; i++) {
        middleware(mockRequest as Request, mockResponse as Response, mockNext);
      }

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(5);
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should block requests exceeding limit', () => {
      // Setup
      const middleware = createRateLimitMiddleware({
        windowMs: 1000, // 1 second for faster testing
        maxRequests: 2
      });

      // Execute first 2 requests (should be allowed)
      middleware(mockRequest as Request, mockResponse as Response, mockNext);
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert first 2 are allowed
      expect(mockNext).toHaveBeenCalledTimes(2);

      // Reset mock for next assertions
      mockNext.mockClear();

      // Execute 3rd request (should be blocked)
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert 3rd is blocked
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(429);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: 'Too many requests, please try again later'
        })
      );
    });

    it('should add rate limit headers', () => {
      // Setup
      const middleware = createRateLimitMiddleware({
        windowMs: 60000,
        maxRequests: 10
      });

      // Execute
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.set).toHaveBeenCalledWith({
        'X-RateLimit-Limit': '10',
        'X-RateLimit-Remaining': expect.any(String),
        'X-RateLimit-Reset': expect.any(String)
      });
    });

    it('should use default options when not provided', () => {
      // Setup
      const middleware = createRateLimitMiddleware();

      // Execute
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle different IP addresses separately', () => {
      // Setup
      const middleware = createRateLimitMiddleware({
        windowMs: 60000,
        maxRequests: 2
      });

      // Execute with different IPs by mocking the IP getter
      const requests = [
        { ...mockRequest, ip: '192.168.1.1' },
        { ...mockRequest, ip: '192.168.1.1' },
        { ...mockRequest, ip: '192.168.1.2' },
        { ...mockRequest, ip: '192.168.1.2' },
        { ...mockRequest, ip: '192.168.1.2' } // This should be blocked
      ];

      requests.forEach((req) => {
        // Mock the IP property for each request
        Object.defineProperty(req, 'ip', { value: req.ip, writable: true });
        middleware(req as Request, mockResponse as Response, mockNext);
      });

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(4); // 2 for each IP
      expect(mockResponse.status).toHaveBeenCalledWith(429); // Last request blocked
    });
  });

  describe('securityHeadersMiddleware', () => {
    it('should add security headers', () => {
      // Execute
      securityHeadersMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.removeHeader).toHaveBeenCalledWith('X-Powered-By');
      expect(mockResponse.set).toHaveBeenCalledWith({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'same-origin'
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it('should not add HSTS header in development', () => {
      // Execute
      securityHeadersMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert - HSTS should NOT be called in development (config is mocked as 'development')
      expect(mockResponse.set).not.toHaveBeenCalledWith(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains'
      );
    });

    it('should not add HSTS header when environment is not production', () => {
      // Execute
      securityHeadersMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockResponse.set).not.toHaveBeenCalledWith(
        'Strict-Transport-Security',
        expect.any(String)
      );
    });
  });

  describe('requestLoggingMiddleware', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should log incoming requests', () => {
      // Setup
      const consoleSpy = jest.spyOn(console, 'log');

      // Execute
      requestLoggingMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(consoleSpy).toHaveBeenCalledWith(
        '[2024-01-01T12:00:00.000Z] GET /api/test - IP: 127.0.0.1'
      );
      expect(mockNext).toHaveBeenCalled();
    });

    it('should log response with status code', () => {
      // Setup
      const consoleSpy = jest.spyOn(console, 'log');
      mockResponse.statusCode = 200;

      // Execute
      requestLoggingMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Trigger finish event
      (mockResponse as any).emit('finish');

      // Assert - check the response log (second call)
      expect(consoleSpy).toHaveBeenNthCalledWith(2,
        expect.stringContaining('GET /api/test 200')
      );
      expect(consoleSpy).toHaveBeenNthCalledWith(2,
        expect.stringContaining('ms')
      );
    });

    it('should color code status codes', () => {
      // Test different status codes
      const testCases = [
        { status: 200, expectedColor: '\x1b[32m' }, // Green for 2xx
        { status: 404, expectedColor: '\x1b[31m' }, // Red for 4xx
        { status: 302, expectedColor: '\x1b[33m' }  // Yellow for 3xx
      ];

      testCases.forEach(({ status, expectedColor }) => {
        // Setup fresh spy for each test case
        const consoleSpy = jest.spyOn(console, 'log');

        mockResponse.statusCode = status;
        requestLoggingMiddleware(mockRequest as Request, mockResponse as Response, mockNext);
        (mockResponse as any).emit('finish');

        // Check the response log (second call)
        expect(consoleSpy).toHaveBeenNthCalledWith(2,
          expect.stringContaining(expectedColor)
        );

        // Clean up spy
        consoleSpy.mockRestore();
      });
    });
  });

  describe('ipWhitelistMiddleware', () => {
    it('should allow requests from whitelisted IPs', () => {
      // Setup
      const middleware = ipWhitelistMiddleware(['127.0.0.1', '192.168.1.1']);

      // Execute
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should block requests from non-whitelisted IPs', () => {
      // Setup
      const middleware = ipWhitelistMiddleware(['192.168.1.1']);
      Object.defineProperty(mockRequest, 'ip', { value: '10.0.0.1', writable: true });

      // Execute
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Access denied'
      });
    });

    it('should allow all requests when whitelist is empty', () => {
      // Setup
      const middleware = ipWhitelistMiddleware([]);
      Object.defineProperty(mockRequest, 'ip', { value: '10.0.0.1', writable: true });

      // Execute
      middleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });
  });

  describe('inputSanitizationMiddleware', () => {
    it('should sanitize query parameters', () => {
      // Setup
      mockRequest.query = {
        search: '<script>alert("xss")</script>',
        normal: 'safe value'
      };

      // Execute
      inputSanitizationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.query.search).toBe('');
      expect(mockRequest.query.normal).toBe('safe value');
      expect(mockNext).toHaveBeenCalled();
    });

    it('should sanitize request body', () => {
      // Setup
      mockRequest.body = {
        comment: '<script>alert("xss")</script>',
        name: 'John Doe',
        nested: {
          description: '<script>alert("nested xss")</script>'
        }
      };

      // Execute
      inputSanitizationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.body.comment).toBe('');
      expect(mockRequest.body.name).toBe('John Doe');
      expect(mockRequest.body.nested.description).toBe('');
      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle non-string values', () => {
      // Setup
      mockRequest.body = {
        number: 123,
        boolean: true,
        array: ['<script>alert("xss")</script>', 'safe'],
        object: { key: '<script>alert("xss")</script>' }
      };

      // Execute
      inputSanitizationMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.body.number).toBe(123);
      expect(mockRequest.body.boolean).toBe(true);
      expect(mockRequest.body.array[0]).toBe('');
      expect(mockRequest.body.array[1]).toBe('safe');
      expect(mockRequest.body.object.key).toBe('');
    });
  });

  describe('apiVersioningMiddleware', () => {
    it('should set default API version', () => {
      // Execute
      apiVersioningMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.apiVersion).toBe('1.0');
      expect(mockResponse.set).toHaveBeenCalledWith('API-Version', '1.0');
      expect(mockNext).toHaveBeenCalled();
    });

    it('should use version from accept-version header', () => {
      // Setup
      mockRequest.headers = { 'accept-version': '2.1' };

      // Execute
      apiVersioningMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.apiVersion).toBe('2.1');
      expect(mockResponse.set).toHaveBeenCalledWith('API-Version', '2.1');
    });

    it('should use version from api-version header', () => {
      // Setup
      mockRequest.headers = { 'api-version': '3.0' };

      // Execute
      apiVersioningMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.apiVersion).toBe('3.0');
      expect(mockResponse.set).toHaveBeenCalledWith('API-Version', '3.0');
    });

    it('should prioritize accept-version over api-version', () => {
      // Setup
      mockRequest.headers = {
        'accept-version': '2.1',
        'api-version': '3.0'
      };

      // Execute
      apiVersioningMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockRequest.apiVersion).toBe('2.1');
      expect(mockResponse.set).toHaveBeenCalledWith('API-Version', '2.1');
    });
  });

  describe('healthCheckMiddleware', () => {
    it('should respond to health check endpoint', () => {
      // Setup
      mockRequest.url = '/health';

      // Execute
      healthCheckMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'healthy',
        timestamp: expect.any(String),
        version: '1.0.0',
        environment: expect.any(String),
        uptime: expect.any(Number)
      });
    });

    it('should respond to api health check endpoint', () => {
      // Setup
      mockRequest.url = '/api/health';

      // Execute
      healthCheckMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith({
        status: 'healthy',
        timestamp: expect.any(String),
        version: '1.0.0',
        environment: expect.any(String),
        uptime: expect.any(Number)
      });
    });

    it('should continue to next middleware for other endpoints', () => {
      // Setup
      mockRequest.url = '/api/users';

      // Execute
      healthCheckMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.json).not.toHaveBeenCalled();
    });
  });
});