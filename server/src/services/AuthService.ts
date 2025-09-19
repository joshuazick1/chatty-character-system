import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { User } from '../types';
import { DatabaseService } from '../storage/DatabaseInterface';
import { config } from '../config/index';

/**
 * Authentication service for user management, JWT tokens, and session handling
 */
export class AuthService {
  private dbService: DatabaseService;

  constructor(dbService: DatabaseService) {
    this.dbService = dbService;
  }

  /**
   * Register a new user with email and password
   */
  async register(email: string, username: string, password: string): Promise<{ user: User; token: string }> {
    // Validate input parameters
    if (!email || !email.trim()) {
      throw new Error('Email is required');
    }
    if (!username || !username.trim()) {
      throw new Error('Username is required');
    }
    if (!password || !password.trim()) {
      throw new Error('Password is required');
    }

    // Validate email format
    if (!AuthService.validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    // Validate password strength
    const passwordValidation = AuthService.validatePassword(password);
    if (!passwordValidation.valid) {
      throw new Error(`Password validation failed: ${passwordValidation.errors.join(', ')}`);
    }

    // Check if user already exists
    const existingUser = await this.dbService.getUserByEmail(email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await this.hashPassword(password);

    // Create user
    const user = await this.dbService.createUser({
      email,
      username,
      password: hashedPassword
    });

    // Generate JWT token
    const token = this.generateToken(user.id);

    // Store auth token in database
    await this.dbService.createAuthToken({
      userId: user.id,
      token,
      expiresAt: this.getTokenExpirationDate(),
      createdAt: new Date()
    });

    return { user, token };
  }

  /**
    * Authenticate user with email and password
    */
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    // Validate input parameters
    if (!email || !email.trim()) {
      throw new Error('Email is required');
    }
    if (!password || !password.trim()) {
      throw new Error('Password is required');
    }

    // Find user by email
    const user = await this.dbService.getUserByEmail(email);

    // Always perform password verification to prevent timing attacks
    // Use a dummy hash for non-existent users to maintain consistent timing
    const passwordHash = user ? user.password : '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPjYQmHqU2iO'; // Dummy bcrypt hash
    const isValidPassword = await this.verifyPassword(password, passwordHash);

    // Check both user existence and password validity
    if (!user || !isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Update last login
    await this.dbService.updateUser(user.id, {
      lastLogin: new Date()
    });

    // Generate new JWT token
    const token = this.generateToken(user.id);

    // Store auth token in database
    await this.dbService.createAuthToken({
      userId: user.id,
      token,
      expiresAt: this.getTokenExpirationDate(),
      createdAt: new Date()
    });

    return { user, token };
  }

  /**
   * Verify JWT token and return user
   */
  async verifyToken(token: string): Promise<User | null> {
    try {
      // Check if token exists in database
      const authToken = await this.dbService.getAuthToken(token);
      if (!authToken) {
        return null;
      }

      // Check if token is expired
      if (new Date() > authToken.expiresAt) {
        await this.dbService.deleteAuthToken(token);
        return null;
      }

      // Verify JWT signature
      const decoded = jwt.verify(token, config.auth.jwtSecret) as { userId: string };

      // Get user
      const user = await this.dbService.getUser(decoded.userId);
      return user;
    } catch (error) {
      return null;
    }
  }

  /**
   * Refresh JWT token
   */
  async refreshToken(oldToken: string): Promise<{ user: User; token: string }> {
    const user = await this.verifyToken(oldToken);
    if (!user) {
      throw new Error('Invalid or expired token');
    }

    // Delete old token
    await this.dbService.deleteAuthToken(oldToken);

    // Generate new token
    const newToken = this.generateToken(user.id);

    // Store new auth token
    await this.dbService.createAuthToken({
      userId: user.id,
      token: newToken,
      expiresAt: this.getTokenExpirationDate(),
      createdAt: new Date()
    });

    return { user, token: newToken };
  }

  /**
   * Logout user by invalidating token
   */
  async logout(token: string): Promise<boolean> {
    return await this.dbService.deleteAuthToken(token);
  }

  /**
   * Get user by ID with authentication check
   */
  async getAuthenticatedUser(userId: string): Promise<User | null> {
    return await this.dbService.getUser(userId);
  }

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, config.auth.bcryptRounds);
  }

  /**
   * Verify password against hash
   */
  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  /**
   * Generate JWT token
   */
  private generateToken(userId: string): string {
    const payload = {
      userId,
      jti: this.generateId(), // Add unique JWT ID
      iat: Math.floor(Date.now() / 1000) // Explicit issued at time
    };
    const secret = config.auth.jwtSecret;

    return jwt.sign(payload, secret);
  }

  /**
   * Generate unique ID for JWT
   */
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Get token expiration date
   */
  private getTokenExpirationDate(): Date {
    const now = new Date();
    const expiresIn = config.auth.jwtExpiresIn;

    if (expiresIn.endsWith('d')) {
      const days = parseInt(expiresIn.slice(0, -1), 10);
      now.setDate(now.getDate() + days);
    } else if (expiresIn.endsWith('h')) {
      const hours = parseInt(expiresIn.slice(0, -1), 10);
      now.setHours(now.getHours() + hours);
    } else if (expiresIn.endsWith('m')) {
      const minutes = parseInt(expiresIn.slice(0, -1), 10);
      now.setMinutes(now.getMinutes() + minutes);
    } else {
      // Default to 7 days
      now.setDate(now.getDate() + 7);
    }

    return now;
  }

  /**
   * Validate email format
   */
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate password strength
   */
  static validatePassword(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}