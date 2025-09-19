import { AuthService } from '../../services/AuthService';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { User } from '../../types';

// Mock dependencies
jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn()
}));

jest.mock('jsonwebtoken', () => ({
  verify: jest.fn(),
  sign: jest.fn()
}));

jest.mock('../../config', () => ({
  config: {
    auth: {
      jwtSecret: 'test-secret',
      jwtExpiresIn: '7d',
      bcryptRounds: 10
    }
  }
}));

const mockBcrypt = require('bcrypt');
const mockJwt = require('jsonwebtoken');
const mockDb = new InMemoryStorage() as any;

describe('AuthService', () => {
  let authService: AuthService;
  let mockUser: User;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    mockBcrypt.hash.mockClear();
    mockBcrypt.compare.mockClear();
    mockJwt.verify.mockClear();
    mockJwt.sign.mockClear();

    // Create service
    authService = new AuthService(mockDb);

    // Setup mock user
    mockUser = {
      id: 'user-1',
      email: 'test@example.com',
      username: 'testuser',
      password: 'hashedpassword',
      createdAt: new Date(),
      lastLogin: new Date()
    };
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      // Setup mocks
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(null);
      mockBcrypt.hash.mockResolvedValue('hashed-password');
      mockDb.createUser = jest.fn().mockResolvedValue(mockUser);
      mockJwt.sign.mockReturnValue('jwt-token');
      mockDb.createAuthToken = jest.fn().mockResolvedValue(undefined);

      // Execute
      const result = await authService.register('test@example.com', 'testuser', 'Password123!');

      // Assert
      expect(mockDb.getUserByEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockBcrypt.hash).toHaveBeenCalledWith('Password123!', 10);
      expect(mockDb.createUser).toHaveBeenCalledWith({
        email: 'test@example.com',
        username: 'testuser',
        password: 'hashed-password'
      });
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1' }),
        'test-secret'
      );
      expect(result).toEqual({
        user: mockUser,
        token: 'jwt-token'
      });
    });

    it('should throw error if user already exists', async () => {
      // Setup
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(mockUser);

      // Execute & Assert
      await expect(authService.register('test@example.com', 'testuser', 'Password123!'))
        .rejects
        .toThrow('User with this email already exists');

      expect(mockDb.getUserByEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockBcrypt.hash).not.toHaveBeenCalled();
    });

    it('should handle bcrypt errors', async () => {
      // Setup
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(null);
      mockBcrypt.hash.mockRejectedValue(new Error('Hashing failed'));

      // Execute & Assert
      await expect(authService.register('test@example.com', 'testuser', 'Password123!'))
        .rejects
        .toThrow('Hashing failed');
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      // Setup mocks
      const userWithPassword = { ...mockUser, password: 'hashed-password' };
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(userWithPassword);
      mockBcrypt.compare.mockResolvedValue(true);
      mockDb.updateUser = jest.fn().mockResolvedValue(undefined);
      mockJwt.sign.mockReturnValue('new-jwt-token');
      mockDb.createAuthToken = jest.fn().mockResolvedValue(undefined);

      // Execute
      const result = await authService.login('test@example.com', 'Password123!');

      // Assert
      expect(mockDb.getUserByEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockBcrypt.compare).toHaveBeenCalledWith('Password123!', 'hashed-password');
      expect(mockDb.updateUser).toHaveBeenCalledWith('user-1', {
        lastLogin: expect.any(Date)
      });
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1' }),
        'test-secret'
      );
      expect(result).toEqual({
        user: userWithPassword,
        token: 'new-jwt-token'
      });
    });

    it('should throw error for invalid email', async () => {
      // Setup
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(null);

      // Execute & Assert
      await expect(authService.login('invalid@example.com', 'Password123!'))
        .rejects
        .toThrow('Invalid email or password');

      // bcrypt.compare should still be called with dummy hash to prevent timing attacks
      expect(mockBcrypt.compare).toHaveBeenCalledWith(
        'Password123!', 
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPjYQmHqU2iO'
      );
    });

    it('should throw error for invalid password', async () => {
      // Setup
      const userWithPassword = { ...mockUser, password: 'hashed-password' };
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(userWithPassword);
      mockBcrypt.compare.mockResolvedValue(false);

      // Execute & Assert
      await expect(authService.login('test@example.com', 'wrongpassword'))
        .rejects
        .toThrow('Invalid email or password');
    });

    it('should handle bcrypt compare errors', async () => {
      // Setup
      const userWithPassword = { ...mockUser, password: 'hashed-password' };
      mockDb.getUserByEmail = jest.fn().mockResolvedValue(userWithPassword);
      mockBcrypt.compare.mockRejectedValue(new Error('Compare failed'));

      // Execute & Assert
      await expect(authService.login('test@example.com', 'Password123!'))
        .rejects
        .toThrow('Compare failed');
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token successfully', async () => {
      // Setup mocks
      const mockAuthToken = {
        id: 'token-1',
        userId: 'user-1',
        token: 'valid-token',
        expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
        createdAt: new Date()
      };

      mockDb.getAuthToken = jest.fn().mockResolvedValue(mockAuthToken);
      mockJwt.verify.mockReturnValue({ userId: 'user-1' });
      mockDb.getUser = jest.fn().mockResolvedValue(mockUser);

      // Execute
      const result = await authService.verifyToken('valid-token');

      // Assert
      expect(mockDb.getAuthToken).toHaveBeenCalledWith('valid-token');
      expect(mockJwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
      expect(mockDb.getUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUser);
    });

    it('should return null for non-existent token', async () => {
      // Setup
      mockDb.getAuthToken = jest.fn().mockResolvedValue(null);

      // Execute
      const result = await authService.verifyToken('invalid-token');

      // Assert
      expect(result).toBeNull();
      expect(mockJwt.verify).not.toHaveBeenCalled();
    });

    it('should return null for expired token', async () => {
      // Setup
      const expiredToken = {
        id: 'token-1',
        userId: 'user-1',
        token: 'expired-token',
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        createdAt: new Date()
      };

      mockDb.getAuthToken = jest.fn().mockResolvedValue(expiredToken);
      mockDb.deleteAuthToken = jest.fn().mockResolvedValue(true);

      // Execute
      const result = await authService.verifyToken('expired-token');

      // Assert
      expect(result).toBeNull();
      expect(mockDb.deleteAuthToken).toHaveBeenCalledWith('expired-token');
      expect(mockJwt.verify).not.toHaveBeenCalled();
    });

    it('should return null for invalid JWT', async () => {
      // Setup
      const mockAuthToken = {
        id: 'token-1',
        userId: 'user-1',
        token: 'invalid-token',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date()
      };

      mockDb.getAuthToken = jest.fn().mockResolvedValue(mockAuthToken);
      mockJwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      // Execute
      const result = await authService.verifyToken('invalid-token');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when user not found', async () => {
      // Setup
      const mockAuthToken = {
        id: 'token-1',
        userId: 'user-1',
        token: 'valid-token',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date()
      };

      mockDb.getAuthToken = jest.fn().mockResolvedValue(mockAuthToken);
      mockJwt.verify.mockReturnValue({ userId: 'user-1' });
      mockDb.getUser = jest.fn().mockResolvedValue(null);

      // Execute
      const result = await authService.verifyToken('valid-token');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      // Setup mocks
      mockDb.getAuthToken = jest.fn().mockResolvedValue({
        id: 'token-1',
        userId: 'user-1',
        token: 'old-token',
        expiresAt: new Date(Date.now() + 3600000),
        createdAt: new Date()
      });
      mockJwt.verify.mockReturnValue({ userId: 'user-1' });
      mockDb.getUser = jest.fn().mockResolvedValue(mockUser);
      mockDb.deleteAuthToken = jest.fn().mockResolvedValue(true);
      mockJwt.sign.mockReturnValue('new-token');
      mockDb.createAuthToken = jest.fn().mockResolvedValue(undefined);

      // Execute
      const result = await authService.refreshToken('old-token');

      // Assert
      expect(mockDb.deleteAuthToken).toHaveBeenCalledWith('old-token');
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1' }),
        'test-secret'
      );
      expect(result).toEqual({
        user: mockUser,
        token: 'new-token'
      });
    });

    it('should throw error for invalid token', async () => {
      // Setup
      mockDb.getAuthToken = jest.fn().mockResolvedValue(null);

      // Execute & Assert
      await expect(authService.refreshToken('invalid-token'))
        .rejects
        .toThrow('Invalid or expired token');
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      // Setup
      mockDb.deleteAuthToken = jest.fn().mockResolvedValue(true);

      // Execute
      const result = await authService.logout('valid-token');

      // Assert
      expect(mockDb.deleteAuthToken).toHaveBeenCalledWith('valid-token');
      expect(result).toBe(true);
    });

    it('should handle logout failures', async () => {
      // Setup
      mockDb.deleteAuthToken = jest.fn().mockResolvedValue(false);

      // Execute
      const result = await authService.logout('invalid-token');

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('getAuthenticatedUser', () => {
    it('should return authenticated user', async () => {
      // Setup
      mockDb.getUser = jest.fn().mockResolvedValue(mockUser);

      // Execute
      const result = await authService.getAuthenticatedUser('user-1');

      // Assert
      expect(mockDb.getUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUser);
    });

    it('should return null when user not found', async () => {
      // Setup
      mockDb.getUser = jest.fn().mockResolvedValue(null);

      // Execute
      const result = await authService.getAuthenticatedUser('nonexistent-user');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('hashPassword', () => {
    it('should hash password successfully', async () => {
      // Setup
      mockBcrypt.hash.mockResolvedValue('hashed-password');

      // Execute
      const result = await (authService as any).hashPassword('Password123!');

      // Assert
      expect(mockBcrypt.hash).toHaveBeenCalledWith('Password123!', 10);
      expect(result).toBe('hashed-password');
    });

    it('should handle hashing errors', async () => {
      // Setup
      mockBcrypt.hash.mockRejectedValue(new Error('Hashing failed'));

      // Execute & Assert
      await expect((authService as any).hashPassword('Password123!'))
        .rejects
        .toThrow('Hashing failed');
    });
  });

  describe('verifyPassword', () => {
    it('should verify password successfully', async () => {
      // Setup
      mockBcrypt.compare.mockResolvedValue(true);

      // Execute
      const result = await (authService as any).verifyPassword('Password123!', 'hashed-password');

      // Assert
      expect(mockBcrypt.compare).toHaveBeenCalledWith('Password123!', 'hashed-password');
      expect(result).toBe(true);
    });

    it('should return false for invalid password', async () => {
      // Setup
      mockBcrypt.compare.mockResolvedValue(false);

      // Execute
      const result = await (authService as any).verifyPassword('wrongpassword', 'hashed-password');

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('generateToken', () => {
    it('should generate JWT token', () => {
      // Setup
      mockJwt.sign.mockReturnValue('generated-token');

      // Execute
      const result = (authService as any).generateToken('user-1');

      // Assert
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1' }),
        'test-secret'
      );
      expect(result).toBe('generated-token');
    });
  });

  describe('getTokenExpirationDate', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2024-01-01T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should calculate expiration for days', () => {
      // Execute
      const result = (authService as any).getTokenExpirationDate();

      // Assert
      expect(result.getTime()).toBe(new Date('2024-01-08T12:00:00Z').getTime()); // 7 days later
    });

    it('should calculate expiration for hours', () => {
      // Mock config for hours
      const originalConfig = require('../../config');
      originalConfig.config.auth.jwtExpiresIn = '24h';

      // Execute
      const result = (authService as any).getTokenExpirationDate();

      // Assert
      expect(result.getTime()).toBe(new Date('2024-01-02T12:00:00Z').getTime()); // 24 hours later

      // Restore
      originalConfig.config.auth.jwtExpiresIn = '7d';
    });

    it('should calculate expiration for minutes', () => {
      // Mock config for minutes
      const originalConfig = require('../../config');
      originalConfig.config.auth.jwtExpiresIn = '60m';

      // Execute
      const result = (authService as any).getTokenExpirationDate();

      // Assert
      expect(result.getTime()).toBe(new Date('2024-01-01T13:00:00Z').getTime()); // 60 minutes later

      // Restore
      originalConfig.config.auth.jwtExpiresIn = '7d';
    });
  });

  describe('Static Methods', () => {
    describe('validateEmail', () => {
      it('should validate correct email format', () => {
        // Execute
        const result = AuthService.validateEmail('test@example.com');

        // Assert
        expect(result).toBe(true);
      });

      it('should reject invalid email format', () => {
        // Test cases - only truly invalid emails
        const invalidEmails = [
          'invalid-email',  // No @ symbol
          'test@',          // No domain
          '@example.com',   // No local part
          'test@.com',      // Invalid domain
          ''                 // Empty string
        ];

        invalidEmails.forEach(email => {
          const result = AuthService.validateEmail(email);
          expect(result).toBe(false);
        });

        // These should actually be valid according to current regex
        const validEmails = [
          'test@example.com',  // Standard valid email
          'user.name+tag@example.co.uk'  // Complex but valid
        ];

        validEmails.forEach(email => {
          const result = AuthService.validateEmail(email);
          expect(result).toBe(true);
        });
      });
    });

    describe('validatePassword', () => {
      it('should validate strong password', () => {
        // Execute
        const result = AuthService.validatePassword('StrongPass123!');

        // Assert
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      it('should reject weak passwords', () => {
        // Test cases
        const testCases = [
          {
            password: 'weak',
            expectedErrors: [
              'Password must be at least 8 characters long',
              'Password must contain at least one uppercase letter',
              'Password must contain at least one number'
            ]
          },
          {
            password: 'weakpassword',
            expectedErrors: [
              'Password must contain at least one uppercase letter',
              'Password must contain at least one number'
            ]
          },
          {
            password: 'Weakpassword',
            expectedErrors: ['Password must contain at least one number']
          },
          {
            password: 'Weak123',
            expectedErrors: ['Password must be at least 8 characters long']
          }
        ];

        testCases.forEach(({ password, expectedErrors }) => {
          const result = AuthService.validatePassword(password);
          expect(result.valid).toBe(false);
          expect(result.errors).toEqual(expectedErrors);
        });
      });
    });
  });
});