import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { config, validateConfig, printConfigSummary } from './config';
import { DatabaseFactory, DatabaseService } from './storage/DatabaseInterface';
import { CharacterCreationService } from './services/CharacterCreationService';
import { AuthService } from './services/AuthService';
import { aiService } from './services/AIService';
import { createAuthMiddleware } from './middleware/auth';
import {
  createRateLimitMiddleware,
  securityHeadersMiddleware,
  requestLoggingMiddleware,
  inputSanitizationMiddleware,
  apiVersioningMiddleware,
  healthCheckMiddleware
} from './middleware/security';
import { CharacterCreationRequest } from './types';

// Load environment variables
dotenv.config();

// Validate configuration
validateConfig();

// Create database service
const database = DatabaseFactory.create(config.database.type);
const dbService = new DatabaseService(database);

// Create authentication service and middleware
const authService = new AuthService(dbService);
const authMiddleware = createAuthMiddleware(dbService);

const app = express();

// Security middleware
app.use(healthCheckMiddleware);
app.use(securityHeadersMiddleware);
app.use(requestLoggingMiddleware);
app.use(createRateLimitMiddleware({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100 // limit each IP to 100 requests per windowMs
}));
app.use(inputSanitizationMiddleware);
app.use(apiVersioningMiddleware);

// Basic middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const stats = dbService.getStats();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'chatty-character-system',
      version: '1.0.0',
      database: {
        type: config.database.type,
        stats
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// API info endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Chatty Character System API',
    version: '1.0.0',
    environment: config.environment,
    database: config.database.type,
      endpoints: {
        health: 'GET /health',
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        refresh: 'POST /api/auth/refresh',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
        characters: 'GET /api/characters',
        character: 'GET /api/characters/:id',
        createCharacter: 'POST /api/characters/create',
        chat: 'POST /api/chat',
        stats: 'GET /api/stats'
      }
  });
});

// Characters endpoint
app.get('/api/characters', async (req, res) => {
  try {
    // For demo purposes, return all characters
    // In production, this would require authentication
    const characters = Array.from((database as any).characters?.values() || []);
    res.json({
      success: true,
      data: characters,
      count: characters.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch characters'
    });
  }
});

// Chat endpoints
app.post('/api/chat/send', authMiddleware.authenticate, async (req, res) => {
  try {
    const { characterId, message, conversationId } = req.body;

    if (!characterId || !message) {
      return res.status(400).json({
        success: false,
        error: 'Character ID and message are required'
      });
    }

    // Get character
    const character = await dbService.getCharacter(characterId);
    if (!character) {
      return res.status(404).json({
        success: false,
        error: 'Character not found'
      });
    }

    // Check ownership
    if (character.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Character does not belong to you'
      });
    }

    // For now, create a simple response
    // In production, this would integrate with AI service
    const userMessage = {
      id: `msg_${Date.now()}`,
      conversationId: conversationId || `conv_${Date.now()}`,
      characterId,
      userId: req.user!.id,
      content: message,
      sender: 'user' as const,
      messageType: 'text' as const,
      timestamp: new Date(),
    };

    // Store user message
    const storedUserMessage = await dbService.createChatMessage({
      conversationId: conversationId || `conv_${Date.now()}`,
      characterId,
      userId: req.user!.id,
      content: message,
      sender: 'user' as const,
      messageType: 'text' as const,
      timestamp: new Date(),
      context: {} as any,
      metadata: {} as any,
    });

    // Generate AI response using the AI service
    let aiResponseContent: string;
    let aiMetadata: any = {};

    try {
      // Get conversation history for context
      const conversationHistory = await dbService.getChatMessages(storedUserMessage.conversationId, 20); // Last 20 messages

      // Build context for AI
      const context = {
        personality: character.personality,
        emotionalState: {
          primaryMood: 'neutral',
          intensity: 0.5,
          secondaryEmotions: [],
          triggers: [],
          stability: 0.8,
          valence: 0,
          arousal: 0.3
        },
        recentMemories: character.memories?.slice(-5) || [], // Last 5 memories
        currentSituation: `Having a conversation with user about: ${message}`,
        conversationState: {
          topic: 'general conversation',
          depth: conversationHistory.length,
          engagement: 0.7,
          lastActivity: new Date(),
          turnCount: conversationHistory.length,
          dominantEmotion: 'neutral',
          relationshipContext: {
            trust: 0.5,
            familiarity: 0.3,
            rapport: 0.4,
            tension: 0.1,
            recentInteractions: []
          }
        },
        contextWindow: {
          messages: conversationHistory.slice(-10), // Last 10 messages for context
          maxTokens: 2000,
          currentTokens: 0,
          keyPoints: [],
        },
        fuzzyMemories: []
      };

      // Generate AI response
      const aiResult = await aiService.generateCharacterResponse({
        character,
        message,
        context,
        conversationHistory
      });

      aiResponseContent = aiResult.content;
      aiMetadata = aiResult.metadata;

    } catch (aiError) {
      console.warn('AI service failed, using fallback response:', aiError);
      // Fallback response if AI service fails
      aiResponseContent = `Hello! I'm ${character.name}. That's interesting what you said about "${message}". Tell me more!`;
    }

    // Store AI response
    const storedAiResponse = await dbService.createChatMessage({
      conversationId: storedUserMessage.conversationId,
      characterId,
      userId: req.user!.id,
      content: aiResponseContent,
      sender: 'character' as const,
      messageType: 'text' as const,
      timestamp: new Date(),
      context: {} as any,
      metadata: aiMetadata,
    });

    // Get or create conversation
    let conversation = await dbService.getConversation(storedUserMessage.conversationId);
    if (!conversation) {
      conversation = await dbService.createConversation({
        characterId,
        userId: req.user!.id,
        title: `Chat with ${character.name}`,
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 2,
        status: 'active',
        tags: [],
        participants: [{
          userId: req.user!.id,
          role: 'owner',
          joinedAt: new Date(),
          lastSeenAt: new Date(),
        }],
        metadata: {
          totalTokens: 0,
          averageResponseTime: 0,
          dominantTopics: [],
          emotionalArc: [],
          memoryReferences: [],
          relationshipChanges: [],
        },
      });
    } else {
      // Update conversation
      await dbService.updateConversation(conversation.id, {
        lastMessageAt: new Date(),
        messageCount: conversation.messageCount + 2,
      });
    }

    res.json({
      success: true,
      data: {
        message: storedUserMessage,
        conversation,
        aiResponse: storedAiResponse,
      }
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send message'
    });
  }
});

app.get('/api/chat/conversation/:characterId', authMiddleware.authenticate, async (req, res) => {
  try {
    const { characterId } = req.params;
    const { conversationId } = req.query;

    // Get character
    const character = await dbService.getCharacter(characterId);
    if (!character) {
      return res.status(404).json({
        success: false,
        error: 'Character not found'
      });
    }

    // Check ownership
    if (character.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Character does not belong to you'
      });
    }

    let conversation;
    if (conversationId) {
      conversation = await dbService.getConversation(conversationId as string);
    } else {
      // Get most recent conversation for this character
      const conversations = await dbService.getConversationsByUser(req.user!.id);
      conversation = conversations.find((c: any) => c.characterId === characterId && c.status === 'active') ||
                    conversations.find((c: any) => c.characterId === characterId);
    }

    res.json({
      success: true,
      data: conversation || null
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get conversation'
    });
  }
});

app.get('/api/chat/messages/:conversationId', authMiddleware.authenticate, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Get conversation to verify ownership
    const conversation = await dbService.getConversation(conversationId);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    // Check ownership through character
    const character = await dbService.getCharacter(conversation.characterId);
    if (!character || character.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Conversation does not belong to you'
      });
    }

    const messages = await dbService.getChatMessages(
      conversationId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get messages'
    });
  }
});

app.post('/api/chat/conversation', authMiddleware.authenticate, async (req, res) => {
  try {
    const { characterId, title } = req.body;

    if (!characterId) {
      return res.status(400).json({
        success: false,
        error: 'Character ID is required'
      });
    }

    // Get character
    const character = await dbService.getCharacter(characterId);
    if (!character) {
      return res.status(404).json({
        success: false,
        error: 'Character not found'
      });
    }

    // Check ownership
    if (character.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Character does not belong to you'
      });
    }

    const conversation = await dbService.createConversation({
      characterId,
      userId: req.user!.id,
      title: title || `Chat with ${character.name}`,
      startedAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 0,
      status: 'active',
      tags: [],
      participants: [{
        userId: req.user!.id,
        role: 'owner',
        joinedAt: new Date(),
        lastSeenAt: new Date(),
      }],
      metadata: {
        totalTokens: 0,
        averageResponseTime: 0,
        dominantTopics: [],
        emotionalArc: [],
        memoryReferences: [],
        relationshipChanges: [],
      },
    });

    res.json({
      success: true,
      data: conversation
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create conversation'
    });
  }
});

// Stats endpoint
app.get('/api/stats', async (req, res) => {
  try {
    const stats = dbService.getStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch stats'
    });
  }
});

// Authentication endpoints

// User registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // Comprehensive input validation
    const validationErrors: string[] = [];

    if (!email?.trim()) {
      validationErrors.push('Email is required');
    } else if (!AuthService.validateEmail(email)) {
      validationErrors.push('Invalid email format');
    } else if (email.length > 254) {
      validationErrors.push('Email cannot exceed 254 characters');
    }

    if (!username?.trim()) {
      validationErrors.push('Username is required');
    } else if (username.length < 3 || username.length > 50) {
      validationErrors.push('Username must be between 3 and 50 characters');
    } else if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
      validationErrors.push('Username can only contain letters, numbers, underscores, and hyphens');
    }

    if (!password) {
      validationErrors.push('Password is required');
    } else {
      const passwordValidation = AuthService.validatePassword(password);
      if (!passwordValidation.valid) {
        validationErrors.push(...passwordValidation.errors);
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Validate email format
    if (!AuthService.validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Validate password strength
    const passwordValidation = AuthService.validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        success: false,
        error: 'Password does not meet requirements',
        details: passwordValidation.errors
      });
    }

    // Register user
    const result = await authService.register(email, username, password);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
          username: result.user.username
        },
        token: result.token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    const message = error instanceof Error ? error.message : 'Registration failed';
    res.status(400).json({
      success: false,
      error: message
    });
  }
});

// User login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Input validation
    const validationErrors: string[] = [];

    if (!email?.trim()) {
      validationErrors.push('Email is required');
    } else if (!AuthService.validateEmail(email)) {
      validationErrors.push('Invalid email format');
    }

    if (!password?.trim()) {
      validationErrors.push('Password is required');
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Authenticate user
    const result = await authService.login(email, password);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
          username: result.user.username
        },
        token: result.token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    const message = error instanceof Error ? error.message : 'Login failed';
    res.status(401).json({
      success: false,
      error: message
    });
  }
});

// Token refresh
app.post('/api/auth/refresh', authMiddleware.authenticate, async (req, res) => {
  try {
    const oldToken = req.headers.authorization?.replace('Bearer ', '');

    if (!oldToken) {
      return res.status(400).json({
        success: false,
        error: 'Token is required'
      });
    }

    // Refresh token
    const result = await authService.refreshToken(oldToken);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        user: {
          id: result.user.id,
          email: result.user.email,
          username: result.user.username
        },
        token: result.token
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    const message = error instanceof Error ? error.message : 'Token refresh failed';
    res.status(401).json({
      success: false,
      error: message
    });
  }
});

// Logout
app.post('/api/auth/logout', authMiddleware.authenticate, async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      await authService.logout(token);
    }

    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Logout failed'
    });
  }
});

// Get current user profile
app.get('/api/auth/me', authMiddleware.authenticate, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated'
      });
    }

    const user = await authService.getAuthenticatedUser(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        }
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user profile'
    });
  }
});

// Get user's characters
app.get('/api/characters', authMiddleware.authenticate, async (req, res) => {
  try {
    const characters = await dbService.getCharactersByUser(req.user!.id);

    res.json({
      success: true,
      data: characters,
      count: characters.length
    });
  } catch (error) {
    console.error('Get characters error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get characters'
    });
  }
});

// Get specific character (with ownership validation)
app.get('/api/characters/:id', authMiddleware.authenticate, async (req, res) => {
  try {
    const characterId = req.params.id;
    const character = await dbService.getCharacter(characterId);

    if (!character) {
      return res.status(404).json({
        success: false,
        error: 'Character not found'
      });
    }

    // Check ownership
    if (character.userId !== req.user!.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Character does not belong to you'
      });
    }

    res.json({
      success: true,
      data: character
    });
  } catch (error) {
    console.error('Get character error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get character'
    });
  }
});

// Character creation endpoint
app.post('/api/characters/create', authMiddleware.authenticate, async (req, res) => {
  try {
    const request: CharacterCreationRequest = req.body;

    // Comprehensive input validation
    const validationErrors: string[] = [];

    // Basic info validation
    if (!request.basicInfo?.name?.trim()) {
      validationErrors.push('Name is required and cannot be empty');
    } else if (request.basicInfo.name.length > 100) {
      validationErrors.push('Name cannot exceed 100 characters');
    }

    if (!request.basicInfo?.age || request.basicInfo.age < 1 || request.basicInfo.age > 150) {
      validationErrors.push('Age must be between 1 and 150');
    }

    if (!request.basicInfo?.gender || !['male', 'female', 'non-binary', 'other'].includes(request.basicInfo.gender)) {
      validationErrors.push('Gender must be one of: male, female, non-binary, other');
    }

    // Physical profile validation
    if (!request.physicalProfile?.build || !['ectomorph', 'mesomorph', 'endomorph', 'custom'].includes(request.physicalProfile.build)) {
      validationErrors.push('Build must be one of: ectomorph, mesomorph, endomorph, custom');
    }

    if (!request.physicalProfile?.fitness || !['sedentary', 'moderate', 'active', 'athletic'].includes(request.physicalProfile.fitness)) {
      validationErrors.push('Fitness level must be one of: sedentary, moderate, active, athletic');
    }

    // Height range validation
    if (request.physicalProfile?.heightRange) {
      const { min, max } = request.physicalProfile.heightRange;
      if (min < 50 || min > 300 || max < 50 || max > 300 || min >= max) {
        validationErrors.push('Height range must be between 50-300 cm with min < max');
      }
    }

    // Personality validation
    if (!request.personality?.style?.trim()) {
      validationErrors.push('Personality style description is required');
    } else if (request.personality.style.length > 1000) {
      validationErrors.push('Personality style cannot exceed 1000 characters');
    }

    // Background validation
    if (!request.background?.occupation?.trim()) {
      validationErrors.push('Occupation is required');
    }

    if (!request.background?.lifestyle?.trim()) {
      validationErrors.push('Lifestyle description is required');
    }

    // Medical history validation
    if (request.background?.medicalHistory?.injuries) {
      request.background.medicalHistory.injuries.forEach((injury, index) => {
        if (typeof injury !== 'string' || injury.length > 500) {
          validationErrors.push(`Injury ${index + 1} must be a string under 500 characters`);
        }
      });
    }

    if (request.background?.medicalHistory?.conditions) {
      request.background.medicalHistory.conditions.forEach((condition, index) => {
        if (typeof condition !== 'string' || condition.length > 200) {
          validationErrors.push(`Condition ${index + 1} must be a string under 200 characters`);
        }
      });
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors
      });
    }

    // Create character using the service
    const result = await CharacterCreationService.createCharacter(request);

    if (result.success) {
      // Set the user ID from authenticated user
      result.character.userId = req.user!.id;

      // Save to database
      await dbService.createCharacter(result.character);
    }

    res.json(result);
  } catch (error) {
    console.error('Character creation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create character'
    });
  }
});

// Initialize database with sample data
async function initializeApp() {
  try {
    console.log('🚀 Initializing Chatty Character System...');
    printConfigSummary();

    await dbService.initialize();
    console.log('✅ Database initialized with sample data');

    const stats = dbService.getStats();
    console.log('📊 Initial data stats:', stats);

  } catch (error) {
    console.error('❌ Failed to initialize application:', error);
    process.exit(1);
  }
}

// Start server
app.listen(config.port, async () => {
  await initializeApp();
  console.log(`🚀 Chatty Character System running on port ${config.port}`);
  console.log(`📊 Health check: http://localhost:${config.port}/health`);
  console.log(`🌐 API: http://localhost:${config.port}`);
});

export default app;