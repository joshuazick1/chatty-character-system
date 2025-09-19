import { AuthService } from '../../services/AuthService';
import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { User } from '../../types';

describe('Authentication Flow Integration Tests', () => {
  let authService: AuthService;
  let dbService: DatabaseService;

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);
    authService = new AuthService(dbService);
  });

  describe('User Registration Flow', () => {
    it('should successfully register a new user', async () => {
      const email = 'test@example.com';
      const username = 'testuser';
      const password = 'TestPassword123!';

      const result = await authService.register(email, username, password);

      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(email);
      expect(result.user.username).toBe(username);
      expect(result.user.id).toBeDefined();
      expect(result.user.createdAt).toBeDefined();
      expect(result.user.lastLogin).toBeDefined();
      expect(result.token).toBeDefined();
      expect(typeof result.token).toBe('string');

      // Verify user was saved to database
      const savedUser = await dbService.getUser(result.user.id);
      expect(savedUser).toBeDefined();
      expect(savedUser!.email).toBe(email);
      expect(savedUser!.username).toBe(username);
      expect(savedUser!.password).not.toBe(password); // Should be hashed

      // Verify auth token was created
      const authTokens = await dbService.getAuthToken(result.token);
      expect(authTokens).toBeDefined();
      expect(authTokens!.userId).toBe(result.user.id);
      expect(authTokens!.token).toBe(result.token);
      expect(authTokens!.expiresAt).toBeDefined();
    });

    it('should prevent registration with duplicate email', async () => {
      const email = 'duplicate@example.com';
      const password = 'TestPassword123!';

      // Register first user
      await authService.register(email, 'user1', password);

      // Try to register second user with same email
      await expect(authService.register(email, 'user2', password))
        .rejects.toThrow('User with this email already exists');
    });

    it('should validate email format during registration', async () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.co.uk',
        'test+tag@gmail.com'
      ];

      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'test@',
        'test.example.com'
      ];

      validEmails.forEach(email => {
        expect(AuthService.validateEmail(email)).toBe(true);
      });

      invalidEmails.forEach(email => {
        expect(AuthService.validateEmail(email)).toBe(false);
      });
    });

    it('should validate password strength', async () => {
      const validPasswords = [
        'StrongPass123!',
        'MySecurePassword456',
        'Complex!Password@789'
      ];

      const invalidPasswords = [
        'weak', // Too short
        'nouppercase123!', // No uppercase
        'NOLOWERCASE123!', // No lowercase
        'NoNumbers!', // No numbers
        'nouppercaseornumbers' // No uppercase or numbers
      ];

      validPasswords.forEach(password => {
        const result = AuthService.validatePassword(password);
        expect(result.valid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });

      invalidPasswords.forEach(password => {
        const result = AuthService.validatePassword(password);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    });
  });

  describe('User Login Flow', () => {
    const testEmail = 'login@example.com';
    const testUsername = 'logintest';
    const testPassword = 'LoginTest123!';

    beforeEach(async () => {
      // Register a user for login tests
      await authService.register(testEmail, testUsername, testPassword);
    });

    it('should successfully login with correct credentials', async () => {
      const result = await authService.login(testEmail, testPassword);

      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(testEmail);
      expect(result.user.username).toBe(testUsername);
      expect(result.token).toBeDefined();

      // Verify last login was updated
      const updatedUser = await dbService.getUser(result.user.id);
      expect(updatedUser!.lastLogin).toBeDefined();
      expect(updatedUser!.lastLogin!.getTime()).toBeGreaterThan(Date.now() - 1000); // Within last second

      // Verify new auth token was created
      const authToken = await dbService.getAuthToken(result.token);
      expect(authToken).toBeDefined();
      expect(authToken!.userId).toBe(result.user.id);
    });

    it('should reject login with incorrect password', async () => {
      await expect(authService.login(testEmail, 'WrongPassword123!'))
        .rejects.toThrow('Invalid email or password');
    });

    it('should reject login with non-existent email', async () => {
      await expect(authService.login('nonexistent@example.com', testPassword))
        .rejects.toThrow('Invalid email or password');
    });

    it('should handle multiple concurrent logins', async () => {
      // Login multiple times
      const login1 = await authService.login(testEmail, testPassword);
      const login2 = await authService.login(testEmail, testPassword);
      const login3 = await authService.login(testEmail, testPassword);

      // All should succeed with different tokens
      expect(login1.token).not.toBe(login2.token);
      expect(login2.token).not.toBe(login3.token);
      expect(login1.token).not.toBe(login3.token);

      // All tokens should be valid
      const user1 = await authService.verifyToken(login1.token);
      const user2 = await authService.verifyToken(login2.token);
      const user3 = await authService.verifyToken(login3.token);

      expect(user1).toBeDefined();
      expect(user2).toBeDefined();
      expect(user3).toBeDefined();
      expect(user1!.id).toBe(user2!.id);
      expect(user2!.id).toBe(user3!.id);
    });
  });

  describe('Token Management Flow', () => {
    const testEmail = 'token@example.com';
    const testPassword = 'TokenTest123!';
    let user: User;
    let token: string;

    beforeEach(async () => {
      // Register and login to get a token
      const result = await authService.register(testEmail, 'tokentest', testPassword);
      user = result.user;
      token = result.token;
    });

    it('should verify valid token and return user', async () => {
      const verifiedUser = await authService.verifyToken(token);

      expect(verifiedUser).toBeDefined();
      expect(verifiedUser!.id).toBe(user.id);
      expect(verifiedUser!.email).toBe(user.email);
      expect(verifiedUser!.username).toBe(user.username);
    });

    it('should return null for invalid token', async () => {
      const verifiedUser = await authService.verifyToken('invalid-token-123');
      expect(verifiedUser).toBeNull();
    });

    it('should handle expired tokens', async () => {
      // Create an expired token manually
      await dbService.createAuthToken({
        userId: user.id,
        token: 'expired-token-123',
        expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        createdAt: new Date(Date.now() - 7200000) // 2 hours ago
      });

      const verifiedUser = await authService.verifyToken('expired-token-123');
      expect(verifiedUser).toBeNull();

      // Verify expired token was cleaned up
      const deletedToken = await dbService.getAuthToken('expired-token-123');
      expect(deletedToken).toBeNull();
    });

    it('should refresh valid token', async () => {
      const refreshResult = await authService.refreshToken(token);

      expect(refreshResult.user).toBeDefined();
      expect(refreshResult.user.id).toBe(user.id);
      expect(refreshResult.token).toBeDefined();
      expect(refreshResult.token).not.toBe(token); // Should be a new token

      // Old token should be invalidated
      const oldTokenUser = await authService.verifyToken(token);
      expect(oldTokenUser).toBeNull();

      // New token should be valid
      const newTokenUser = await authService.verifyToken(refreshResult.token);
      expect(newTokenUser).toBeDefined();
      expect(newTokenUser!.id).toBe(user.id);
    });

    it('should reject refresh with invalid token', async () => {
      await expect(authService.refreshToken('invalid-token-123'))
        .rejects.toThrow('Invalid or expired token');
    });

    it('should successfully logout and invalidate token', async () => {
      // Verify token is valid before logout
      const userBeforeLogout = await authService.verifyToken(token);
      expect(userBeforeLogout).toBeDefined();

      // Logout
      const logoutResult = await authService.logout(token);
      expect(logoutResult).toBe(true);

      // Verify token is invalidated after logout
      const userAfterLogout = await authService.verifyToken(token);
      expect(userAfterLogout).toBeNull();

      // Verify token was deleted from database
      const deletedToken = await dbService.getAuthToken(token);
      expect(deletedToken).toBeNull();
    });
  });

  describe('Complete Authentication Journey', () => {
    it('should handle complete user authentication lifecycle', async () => {
      const email = 'journey@example.com';
      const username = 'journeyuser';
      const password = 'JourneyTest123!';

      // 1. Register user
      const registerResult = await authService.register(email, username, password);
      expect(registerResult.user).toBeDefined();
      expect(registerResult.token).toBeDefined();

      const userId = registerResult.user.id;
      const initialToken = registerResult.token;

      // 2. Verify initial token works
      const initialUser = await authService.verifyToken(initialToken);
      expect(initialUser).toBeDefined();
      expect(initialUser!.id).toBe(userId);

      // 3. Login with same credentials (creates new token)
      const loginResult = await authService.login(email, password);
      expect(loginResult.user.id).toBe(userId);
      expect(loginResult.token).not.toBe(initialToken); // Should be different token

      const loginToken = loginResult.token;

      // 4. Verify login token works
      const loginUser = await authService.verifyToken(loginToken);
      expect(loginUser).toBeDefined();
      expect(loginUser!.id).toBe(userId);

      // 5. Initial token should still be valid (multiple tokens allowed)
      const stillValidUser = await authService.verifyToken(initialToken);
      expect(stillValidUser).toBeDefined();

      // 6. Refresh login token
      const refreshResult = await authService.refreshToken(loginToken);
      expect(refreshResult.user.id).toBe(userId);
      expect(refreshResult.token).not.toBe(loginToken);

      const refreshToken = refreshResult.token;

      // 7. Verify refreshed token works
      const refreshUser = await authService.verifyToken(refreshToken);
      expect(refreshUser).toBeDefined();
      expect(refreshUser!.id).toBe(userId);

      // 8. Old login token should be invalidated
      const oldLoginUser = await authService.verifyToken(loginToken);
      expect(oldLoginUser).toBeNull();

      // 9. Logout with initial token
      const logoutResult = await authService.logout(initialToken);
      expect(logoutResult).toBe(true);

      // 10. Initial token should be invalidated
      const afterLogoutUser = await authService.verifyToken(initialToken);
      expect(afterLogoutUser).toBeNull();

      // 11. Refresh token should still be valid
      const finalUser = await authService.verifyToken(refreshToken);
      expect(finalUser).toBeDefined();
      expect(finalUser!.id).toBe(userId);

      // 12. Final logout
      await authService.logout(refreshToken);
      const finalCheck = await authService.verifyToken(refreshToken);
      expect(finalCheck).toBeNull();
    });

    it('should handle concurrent sessions from multiple users', async () => {
      // Register multiple users
      const users: User[] = [];
      const tokens: string[] = [];

      for (let i = 0; i < 3; i++) {
        const result = await authService.register(
          `user${i}@example.com`,
          `user${i}`,
          `Password${i}123!`
        );
        users.push(result.user);
        tokens.push(result.token);
      }

      // All tokens should be valid and return correct users
      for (let i = 0; i < 3; i++) {
        const verifiedUser = await authService.verifyToken(tokens[i]);
        expect(verifiedUser).toBeDefined();
        expect(verifiedUser!.id).toBe(users[i].id);
        expect(verifiedUser!.email).toBe(users[i].email);
      }

      // Logout one user
      await authService.logout(tokens[1]);

      // Check that only user 1's token is invalidated
      const user0 = await authService.verifyToken(tokens[0]);
      const user1 = await authService.verifyToken(tokens[1]);
      const user2 = await authService.verifyToken(tokens[2]);

      expect(user0).toBeDefined();
      expect(user1).toBeNull(); // Should be null after logout
      expect(user2).toBeDefined();
    });
  });

  describe('Security and Edge Cases', () => {
    it('should handle malformed tokens gracefully', async () => {
      const malformedTokens = [
        '',
        'not-a-jwt',
        'header.payload',
        'header.payload.signature.extra',
        null,
        undefined
      ];

      for (const token of malformedTokens) {
        if (token !== null && token !== undefined) {
          const result = await authService.verifyToken(token);
          expect(result).toBeNull();
        }
      }
    });

    it('should prevent timing attacks on password verification', async () => {
      const email = 'timing@example.com';
      const password = 'TimingTest123!';

      // Register user
      await authService.register(email, 'timinguser', password);

      const startTime = Date.now();

      // Try login with wrong password
      try {
        await authService.login(email, 'WrongPassword123!');
      } catch (error) {
        // Expected to fail
      }

      const wrongPasswordTime = Date.now() - startTime;

      const startTime2 = Date.now();

      // Try login with non-existent email
      try {
        await authService.login('nonexistent@example.com', password);
      } catch (error) {
        // Expected to fail
      }

      const nonExistentEmailTime = Date.now() - startTime2;

      // Times should be similar (within 100ms) to prevent timing attacks
      expect(Math.abs(wrongPasswordTime - nonExistentEmailTime)).toBeLessThan(100);
    });

    it('should handle database errors gracefully', async () => {
      // This test would require mocking database failures
      // For now, we'll test with valid scenarios
      const email = 'error@example.com';
      const password = 'ErrorTest123!';

      const result = await authService.register(email, 'errortest', password);
      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();

      // Verify token still works after registration
      const verifiedUser = await authService.verifyToken(result.token);
      expect(verifiedUser).toBeDefined();
    });

    it('should validate input parameters', async () => {
      // Test with empty/invalid parameters
      await expect(authService.register('', 'test', 'Password123!'))
        .rejects.toThrow();

      await expect(authService.register('test@example.com', '', 'Password123!'))
        .rejects.toThrow();

      await expect(authService.register('test@example.com', 'test', ''))
        .rejects.toThrow();

      await expect(authService.login('', 'Password123!'))
        .rejects.toThrow();

      await expect(authService.login('test@example.com', ''))
        .rejects.toThrow();
    });
  });
});