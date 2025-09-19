import { Request, Response, NextFunction } from 'express';
import { AuthMiddleware, createAuthMiddleware, requireCharacterOwner } from '../../middleware/auth';
import { AuthService } from '../../services/AuthService';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { User } from '../../types';

// Mock AuthService
jest.mock('../../services/AuthService');

const mockAuthService = AuthService as jest.MockedClass<typeof AuthService>;
const mockDb = new InMemoryStorage() as any;

describe('AuthMiddleware', () => {
  let authMiddleware: AuthMiddleware;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockUser: User;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create mock instances
    const mockAuthServiceInstance = {
      verifyToken: jest.fn()
    } as any;

    mockAuthService.mockImplementation(() => mockAuthServiceInstance);

    authMiddleware = new AuthMiddleware(mockAuthServiceInstance, mockDb);

    // Setup mock request/response
    mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      username: 'testuser',
      password: 'hashedpassword',
      createdAt: new Date(),
      lastLogin: new Date()
    };

    mockRequest = {
      headers: {},
      params: {},
      user: undefined
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      removeHeader: jest.fn()
    };

    mockNext = jest.fn();
  });

  describe('authenticate', () => {
    it('should authenticate valid token and attach user to request', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer valid-token' };
      (authMiddleware as any).authService.verifyToken.mockResolvedValue(mockUser);

      // Execute
      await authMiddleware.authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        username: mockUser.username
      });
      expect((authMiddleware as any).authService.verifyToken).toHaveBeenCalledWith('valid-token');
    });

    it('should return 401 for missing token', async () => {
      // Setup
      mockRequest.headers = {};

      // Execute
      await authMiddleware.authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Access token is required'
      });
    });

    it('should return 401 for invalid token', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer invalid-token' };
      (authMiddleware as any).authService.verifyToken.mockResolvedValue(null);

      // Execute
      await authMiddleware.authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Invalid or expired token'
      });
    });

    it('should handle token without Bearer prefix', async () => {
      // Setup
      mockRequest.headers = { authorization: 'valid-token' };
      (authMiddleware as any).authService.verifyToken.mockResolvedValue(mockUser);

      // Execute
      await authMiddleware.authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect((authMiddleware as any).authService.verifyToken).toHaveBeenCalledWith('valid-token');
    });

    it('should handle authentication service errors', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer error-token' };
      (authMiddleware as any).authService.verifyToken.mockRejectedValue(new Error('Service error'));

      // Execute
      await authMiddleware.authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Authentication failed'
      });
    });
  });

  describe('optionalAuth', () => {
    it('should attach user when valid token provided', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer valid-token' };
      (authMiddleware as any).authService.verifyToken.mockResolvedValue(mockUser);

      // Execute
      await authMiddleware.optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toEqual({
        id: mockUser.id,
        email: mockUser.email,
        username: mockUser.username
      });
    });

    it('should continue without user when no token provided', async () => {
      // Setup
      mockRequest.headers = {};

      // Execute
      await authMiddleware.optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    it('should continue without user when invalid token provided', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer invalid-token' };
      (authMiddleware as any).authService.verifyToken.mockResolvedValue(null);

      // Execute
      await authMiddleware.optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    it('should continue on authentication service errors', async () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer error-token' };
      (authMiddleware as any).authService.verifyToken.mockRejectedValue(new Error('Service error'));

      // Execute
      await authMiddleware.optionalAuth(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });
  });

  describe('requireCharacterOwnership', () => {
    let characterOwnershipMiddleware: any;

    beforeEach(() => {
      characterOwnershipMiddleware = requireCharacterOwner(authMiddleware, 'characterId');
    });

    it('should allow access when user owns character', async () => {
      // Setup
      mockRequest.user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      mockRequest.params = { characterId: 'char-1' };

      const mockCharacter = {
        id: 'char-1',
        userId: 'user-1',
        name: 'Test Character'
      };

      mockDb.getCharacter = jest.fn().mockResolvedValue(mockCharacter);

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect(mockDb.getCharacter).toHaveBeenCalledWith('char-1');
    });

    it('should return 401 when user not authenticated', async () => {
      // Setup
      mockRequest.user = undefined;
      mockRequest.params = { characterId: 'char-1' };

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Authentication required'
      });
    });

    it('should return 400 when character ID not provided', async () => {
      // Setup
      mockRequest.user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      mockRequest.params = {};

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Character ID is required'
      });
    });

    it('should return 404 when character not found', async () => {
      // Setup
      mockRequest.user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      mockRequest.params = { characterId: 'char-1' };

      mockDb.getCharacter = jest.fn().mockResolvedValue(null);

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Character not found'
      });
    });

    it('should return 403 when user does not own character', async () => {
      // Setup
      mockRequest.user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      mockRequest.params = { characterId: 'char-1' };

      const mockCharacter = {
        id: 'char-1',
        userId: 'user-2', // Different user
        name: 'Test Character'
      };

      mockDb.getCharacter = jest.fn().mockResolvedValue(mockCharacter);

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'You do not have permission to access this character'
      });
    });

    it('should handle database errors gracefully', async () => {
      // Setup
      mockRequest.user = { id: 'user-1', email: 'test@example.com', username: 'testuser' };
      mockRequest.params = { characterId: 'char-1' };

      mockDb.getCharacter = jest.fn().mockRejectedValue(new Error('Database error'));

      // Execute
      await characterOwnershipMiddleware(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Authorization check failed'
      });
    });
  });

  describe('requireAdmin', () => {
    it('should allow access for admin user', async () => {
      // Setup
      mockRequest.user = { id: 'admin-user', email: 'admin@example.com', username: 'admin' };

      // Mock admin check
      (authMiddleware as any).checkAdminStatus = jest.fn().mockResolvedValue(true);

      // Execute
      await authMiddleware.requireAdmin(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalled();
      expect((authMiddleware as any).checkAdminStatus).toHaveBeenCalledWith('admin-user');
    });

    it('should deny access for non-admin user', async () => {
      // Setup
      mockRequest.user = { id: 'regular-user', email: 'user@example.com', username: 'user' };

      // Mock admin check
      (authMiddleware as any).checkAdminStatus = jest.fn().mockResolvedValue(false);

      // Execute
      await authMiddleware.requireAdmin(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Admin access required'
      });
    });

    it('should return 401 when user not authenticated', async () => {
      // Setup
      mockRequest.user = undefined;

      // Execute
      await authMiddleware.requireAdmin(mockRequest as Request, mockResponse as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Authentication required'
      });
    });
  });

  describe('checkAdminStatus', () => {
    beforeEach(() => {
      // Mock environment variables
      process.env.ADMIN_EMAILS = 'admin@example.com,superadmin@example.com';
      process.env.ADMIN_USER_IDS = 'admin-user-1,admin-user-2';
    });

    afterEach(() => {
      delete process.env.ADMIN_EMAILS;
      delete process.env.ADMIN_USER_IDS;
    });

    it('should return true for admin email', async () => {
      // Setup
      const adminUser = {
        id: 'user-1',
        email: 'admin@example.com',
        username: 'admin'
      };

      mockDb.getUser = jest.fn().mockResolvedValue(adminUser);

      // Execute
      const result = await (authMiddleware as any).checkAdminStatus('user-1');

      // Assert
      expect(result).toBe(true);
      expect(mockDb.getUser).toHaveBeenCalledWith('user-1');
    });

    it('should return true for admin user ID', async () => {
      // Setup
      const adminUser = {
        id: 'admin-user-1',
        email: 'regular@example.com',
        username: 'admin'
      };

      mockDb.getUser = jest.fn().mockResolvedValue(adminUser);

      // Execute
      const result = await (authMiddleware as any).checkAdminStatus('admin-user-1');

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for non-admin user', async () => {
      // Setup
      const regularUser = {
        id: 'user-1',
        email: 'regular@example.com',
        username: 'user'
      };

      mockDb.getUser = jest.fn().mockResolvedValue(regularUser);

      // Execute
      const result = await (authMiddleware as any).checkAdminStatus('user-1');

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when user not found', async () => {
      // Setup
      mockDb.getUser = jest.fn().mockResolvedValue(null);

      // Execute
      const result = await (authMiddleware as any).checkAdminStatus('nonexistent-user');

      // Assert
      expect(result).toBe(false);
    });

    it('should handle database errors', async () => {
      // Setup
      mockDb.getUser = jest.fn().mockRejectedValue(new Error('Database error'));

      // Execute
      const result = await (authMiddleware as any).checkAdminStatus('user-1');

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from Bearer header', () => {
      // Setup
      mockRequest.headers = { authorization: 'Bearer test-token' };

      // Execute
      const result = (authMiddleware as any).extractTokenFromHeader(mockRequest);

      // Assert
      expect(result).toBe('test-token');
    });

    it('should return token directly when no Bearer prefix', () => {
      // Setup
      mockRequest.headers = { authorization: 'direct-token' };

      // Execute
      const result = (authMiddleware as any).extractTokenFromHeader(mockRequest);

      // Assert
      expect(result).toBe('direct-token');
    });

    it('should return null when no authorization header', () => {
      // Setup
      mockRequest.headers = {};

      // Execute
      const result = (authMiddleware as any).extractTokenFromHeader(mockRequest);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('Factory Function', () => {
    it('should create auth middleware with database service', () => {
      // Execute
      const middleware = createAuthMiddleware(mockDb);

      // Assert
      expect(middleware).toBeInstanceOf(AuthMiddleware);
    });
  });
});