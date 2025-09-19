import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { DatabaseService } from '../storage/DatabaseInterface';

// Extend Express Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
      };
    }
  }
}

/**
 * Authentication middleware for JWT token validation
 */
export class AuthMiddleware {
  private authService: AuthService;
  private dbService: DatabaseService;

  constructor(authService: AuthService, dbService: DatabaseService) {
    this.authService = authService;
    this.dbService = dbService;
  }

  /**
   * Middleware to authenticate requests using JWT tokens
   * Extracts token from Authorization header and validates it
   */
  authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = this.extractTokenFromHeader(req);

      if (!token) {
        res.status(401).json({
          success: false,
          error: 'Access token is required'
        });
        return;
      }

      const user = await this.authService.verifyToken(token);

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'Invalid or expired token'
        });
        return;
      }

      // Attach user to request object
      req.user = {
        id: user.id,
        email: user.email,
        username: user.username
      };

      next();
    } catch (error) {
      console.error('Authentication error:', error);
      res.status(500).json({
        success: false,
        error: 'Authentication failed'
      });
    }
  };

  /**
   * Optional authentication middleware
   * Attaches user to request if token is valid, but doesn't fail if no token
   */
  optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = this.extractTokenFromHeader(req);

      if (token) {
        const user = await this.authService.verifyToken(token);
        if (user) {
          req.user = {
            id: user.id,
            email: user.email,
            username: user.username
          };
        }
      }

      next();
    } catch (error) {
      // For optional auth, we don't fail on errors
      console.error('Optional authentication error:', error);
      next();
    }
  };

  /**
    * Middleware to check if user owns a specific character
    * Requires authentication middleware to be run first
    */
   requireCharacterOwnership(characterIdParam: string = 'id') {
     return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
       try {
         if (!req.user) {
           res.status(401).json({
             success: false,
             error: 'Authentication required'
           });
           return;
         }

         const characterId = req.params[characterIdParam];
         if (!characterId) {
           res.status(400).json({
             success: false,
             error: 'Character ID is required'
           });
           return;
         }

         // Check if the character belongs to the authenticated user
         const character = await this.dbService.getCharacter(characterId);
         if (!character) {
           res.status(404).json({
             success: false,
             error: 'Character not found'
           });
           return;
         }

         if (character.userId !== req.user!.id) {
           res.status(403).json({
             success: false,
             error: 'You do not have permission to access this character'
           });
           return;
         }

         next();
       } catch (error) {
         console.error('Character ownership check error:', error);
         res.status(500).json({
           success: false,
           error: 'Authorization check failed'
         });
       }
     };
   }

  /**
   * Admin-only middleware
   * Requires authentication and admin role
   */
  requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
        return;
      }

      // Check if user has admin privileges
      // For now, implement simple admin check based on email domain or specific user IDs
      // In production, this would check user.roles or user.permissions
      const isAdmin = await this.checkAdminStatus(req.user!.id);

      if (!isAdmin) {
        res.status(403).json({
          success: false,
          error: 'Admin access required'
        });
        return;
      }

      next();
    } catch (error) {
      console.error('Admin check error:', error);
      res.status(500).json({
        success: false,
        error: 'Authorization check failed'
      });
    }
  };

  /**
   * Check if user has admin privileges
   * TODO: In production, implement proper role-based access control
   */
  private async checkAdminStatus(userId: string): Promise<boolean> {
    try {
      const user = await this.dbService.getUser(userId);
      if (!user) return false;

      // Simple admin check - can be enhanced with proper role system
      // For now, consider users with 'admin' in their email as admins
      // In production, you'd have a roles/permissions table
      const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [];
      const isAdminByEmail = adminEmails.includes(user.email);

      // Or check specific user IDs
      const adminUserIds = process.env.ADMIN_USER_IDS?.split(',') || [];
      const isAdminById = adminUserIds.includes(user.id);

      return isAdminByEmail || isAdminById;
    } catch (error) {
      console.error('Admin status check error:', error);
      return false;
    }
  }

  /**
   * Extract JWT token from Authorization header
   */
  private extractTokenFromHeader(req: Request): string | null {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return null;
    }

    // Check for Bearer token format
    if (authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Check for token in header directly
    return authHeader;
  }
}

/**
 * Create authentication middleware instance
 */
export function createAuthMiddleware(dbService: DatabaseService): AuthMiddleware {
  const authService = new AuthService(dbService);
  return new AuthMiddleware(authService, dbService);
}

/**
 * Helper function to get current user from request
 */
export function getCurrentUser(req: Request) {
  return req.user;
}

/**
 * Helper function to require authentication
 */
export function requireAuth(authMiddleware: AuthMiddleware) {
  return authMiddleware.authenticate;
}

/**
 * Helper function to require admin access
 */
export function requireAdminAccess(authMiddleware: AuthMiddleware) {
  return authMiddleware.requireAdmin;
}

/**
 * Helper function to require character ownership
 */
export function requireCharacterOwner(authMiddleware: AuthMiddleware, characterIdParam?: string) {
  return authMiddleware.requireCharacterOwnership(characterIdParam);
}