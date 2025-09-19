import { MessageProcessor, ProcessingOptions } from '../../services/MessageProcessor';
import { MessageValidator } from '../../services/MessageValidator';
import { MessageSanitizer } from '../../services/MessageSanitizer';
import { MessageRouter } from '../../services/MessageRouter';
import { AIService } from '../../services/AIService';
import { ConversationContextBuilder } from '../../services/ConversationContextBuilder';
import { ChatMessage, Character, Conversation } from '../../types';

// Mock dependencies
jest.mock('../../services/MessageValidator');
jest.mock('../../services/MessageSanitizer');
jest.mock('../../services/MessageRouter');
jest.mock('../../services/AIService');
jest.mock('../../services/ConversationContextBuilder');

describe('MessageProcessor', () => {
  let processor: MessageProcessor;
  let mockValidator: jest.Mocked<MessageValidator>;
  let mockSanitizer: jest.Mocked<MessageSanitizer>;
  let mockRouter: jest.Mocked<MessageRouter>;
  let mockAIService: jest.Mocked<AIService>;
  let mockContextBuilder: jest.Mocked<ConversationContextBuilder>;

  const mockCharacter: Character = {
    id: 'char-1',
    userId: 'user-1',
    name: 'Test Character',
    age: 25,
    gender: 'female',
    personality: {
      traits: { openness: 0.8, extraversion: 0.6 },
      values: ['creativity'],
      motivations: ['helping others'],
      fears: ['failure'],
      goals: ['build connections']
    },
    physical: {
      height: 165,
      weight: 60,
      build: 'mesomorph',
      hair: { color: 'brown', style: 'long', length: 'shoulder' },
      eyes: { color: 'blue', shape: 'round' },
      skin: { tone: 'fair', type: 'normal' },
      measurements: { chest: 85, waist: 65, hips: 90, thigh: 50, arm: 25 },
      health: { overall: 85, conditions: [], fitness: 80, energy: 75 },
      injuries: [],
      adaptations: [],
      functionalCapabilities: {
        mobility: 95,
        strength: 85,
        dexterity: 90,
        endurance: 88,
        sensory: 100,
        limitations: [],
        adaptations: []
      }
    },
    memories: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockConversation: Conversation = {
    id: 'conv-1',
    characterId: 'char-1',
    userId: 'user-1',
    title: 'Test Conversation',
    startedAt: new Date(),
    lastMessageAt: new Date(),
    messageCount: 5,
    status: 'active',
    tags: ['test'],
    summary: 'A test conversation',
    participants: [
      { userId: 'user-1', role: 'owner', joinedAt: new Date(), lastSeenAt: new Date() },
      { userId: 'char-1', role: 'participant', joinedAt: new Date(), lastSeenAt: new Date() }
    ],
    metadata: {
      totalTokens: 1000,
      averageResponseTime: 1500,
      dominantTopics: ['test'],
      emotionalArc: [],
      memoryReferences: [],
      relationshipChanges: []
    }
  };

  const mockMessage: ChatMessage = {
    id: 'msg-1',
    conversationId: 'conv-1',
    characterId: 'char-1',
    userId: 'user-1',
    content: 'Hello, how are you?',
    sender: 'user',
    messageType: 'text',
    timestamp: new Date(),
    context: {
      personality: {},
      emotionalState: {
        primaryMood: 'neutral',
        intensity: 0.5,
        secondaryEmotions: [],
        triggers: [],
        stability: 0.8,
        valence: 0,
        arousal: 0.3
      },
      recentMemories: [],
      currentSituation: 'casual conversation',
      conversationState: {
        topic: 'general',
        depth: 1,
        engagement: 0.7,
        lastActivity: new Date(),
        turnCount: 1,
        dominantEmotion: 'neutral',
        relationshipContext: {
          trust: 0.8,
          familiarity: 0.6,
          rapport: 0.7,
          tension: 0.1,
          recentInteractions: []
        }
      },
      contextWindow: {
        messages: [],
        maxTokens: 4000,
        currentTokens: 0,
        keyPoints: []
      }
    },
    metadata: {
      processingTime: 150,
      confidence: 0.85,
      tokensUsed: 25,
      modelUsed: 'gpt-4',
      personalityInfluence: {},
      memoryInfluence: [],
      emotionalTriggers: [],
      decisionFactors: []
    },
    reactions: [],
    threadId: undefined,
    replyToId: undefined
  };

  const mockMessageHistory: ChatMessage[] = [
    {
      ...mockMessage,
      id: 'msg-2',
      content: 'I\'m doing well, thank you!',
      sender: 'character',
      timestamp: new Date(Date.now() - 60000)
    }
  ];

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create mock instances
    mockValidator = new MessageValidator() as jest.Mocked<MessageValidator>;
    mockSanitizer = new MessageSanitizer() as jest.Mocked<MessageSanitizer>;
    mockRouter = new MessageRouter() as jest.Mocked<MessageRouter>;
    mockAIService = new AIService() as jest.Mocked<AIService>;
    mockContextBuilder = new ConversationContextBuilder() as jest.Mocked<ConversationContextBuilder>;

    // Setup default mock behaviors
    mockValidator.validateMessage.mockResolvedValue({
      isValid: true,
      errors: [],
      warnings: []
    });

    mockSanitizer.sanitizeMessage.mockReturnValue({
      originalContent: mockMessage.content,
      sanitizedContent: mockMessage.content,
      changes: [],
      warnings: []
    });

    mockRouter.routeMessage.mockResolvedValue({
      service: 'ollama',
      model: 'qwen3:8b',
      priority: 0.8,
      reasoning: ['Good fit for personality-driven content'],
      fallbackServices: ['openai']
    });

    mockAIService.generateCharacterResponse.mockResolvedValue({
      content: 'I\'m doing great! How about you?',
      metadata: {
        confidence: 0.9,
        modelUsed: 'qwen3:8b',
        tokensUsed: 45,
        processingTime: 200,
        personalityInfluence: {},
        memoryInfluence: [],
        emotionalTriggers: [],
        decisionFactors: []
      },
      context: {
        personality: mockCharacter.personality,
        emotionalState: {
          primaryMood: 'neutral',
          intensity: 0.5,
          secondaryEmotions: [],
          triggers: [],
          stability: 0.8,
          valence: 0,
          arousal: 0.3
        },
        recentMemories: [],
        currentSituation: 'casual conversation',
        conversationState: {
          topic: 'general',
          depth: 1,
          engagement: 0.7,
          lastActivity: new Date(),
          turnCount: 1,
          dominantEmotion: 'neutral',
          relationshipContext: {
            trust: 0.8,
            familiarity: 0.6,
            rapport: 0.7,
            tension: 0.1,
            recentInteractions: []
          }
        },
        contextWindow: {
          messages: mockMessageHistory,
          maxTokens: 4000,
          currentTokens: 150,
          keyPoints: ['Greeting exchange']
        }
      }
    });

    mockContextBuilder.buildContext.mockResolvedValue({
      personality: mockCharacter.personality,
      emotionalState: {
        primaryMood: 'neutral',
        intensity: 0.5,
        secondaryEmotions: [],
        triggers: [],
        stability: 0.8,
        valence: 0,
        arousal: 0.3
      },
      recentMemories: [],
      currentSituation: 'casual conversation',
      conversationState: {
        topic: 'general',
        depth: 1,
        engagement: 0.7,
        lastActivity: new Date(),
        turnCount: 1,
        dominantEmotion: 'neutral',
        relationshipContext: {
          trust: 0.8,
          familiarity: 0.6,
          rapport: 0.7,
          tension: 0.1,
          recentInteractions: []
        }
      },
      contextWindow: {
        messages: mockMessageHistory,
        maxTokens: 4000,
        currentTokens: 150,
        keyPoints: ['Greeting exchange']
      }
    });

    // Create processor with mocks
    processor = new MessageProcessor(
      mockValidator,
      mockSanitizer,
      mockRouter,
      mockAIService,
      mockContextBuilder
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllTimers();
  });

  describe('Initialization', () => {
    it('should initialize with provided dependencies', () => {
      expect(processor).toBeDefined();
    });

    it('should create default dependencies when not provided', () => {
      const defaultProcessor = new MessageProcessor();
      expect(defaultProcessor).toBeDefined();
    });
  });

  describe('processMessage', () => {
    it('should process message successfully through complete pipeline', async () => {
      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        includeMetadata: true
      };

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(result.success).toBe(true);
      expect(result.message).toBeDefined();
      expect(result.validation).toBeDefined();
      expect(result.sanitization).toBeDefined();
      expect(result.routing).toBeDefined();
      expect(result.aiResponse).toBeDefined();
      expect(result.processingTime).toBeGreaterThanOrEqual(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle validation failures gracefully', async () => {
      mockValidator.validateMessage.mockResolvedValue({
        isValid: false,
        errors: ['Invalid message format'],
        warnings: []
      });

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Invalid message format');
      expect(mockSanitizer.sanitizeMessage).not.toHaveBeenCalled();
    });

    it('should skip validation when disabled', async () => {
      const options: ProcessingOptions = { validate: false };

      await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(mockValidator.validateMessage).not.toHaveBeenCalled();
    });

    it('should skip sanitization when disabled', async () => {
      const options: ProcessingOptions = { sanitize: false };

      await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(mockSanitizer.sanitizeMessage).not.toHaveBeenCalled();
    });

    it('should skip routing when disabled', async () => {
      const options: ProcessingOptions = { route: false };

      await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(mockRouter.routeMessage).not.toHaveBeenCalled();
    });

    it('should handle AI service errors with fallback', async () => {
      // Mock all AI service calls to fail
      mockAIService.generateCharacterResponse.mockRejectedValue(new Error('AI service error'));

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should include metadata when requested', async () => {
      const options: ProcessingOptions = { includeMetadata: true };

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(result.message.metadata).toBeDefined();
      expect(result.message.metadata!.processingTime).toBeGreaterThan(0);
      expect(result.message.metadata!.confidence).toBeDefined();
    });

    it('should handle empty message history', async () => {
      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        []
      );

      expect(result.success).toBe(true);
    });

    it('should process messages with different content types', async () => {
      const actionMessage = { ...mockMessage, messageType: 'action' as const, content: '/wave' };

      const result = await processor.processMessage(
        actionMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(true);
      expect(result.message.messageType).toBe('action');
    });

    it('should handle long processing times', async () => {
      mockAIService.generateCharacterResponse.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({
          content: 'Slow response',
          metadata: {
            confidence: 0.8,
            modelUsed: 'slow-model',
            tokensUsed: 30,
            processingTime: 5000,
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: [],
            decisionFactors: []
          },
          context: {
            personality: mockCharacter.personality,
            emotionalState: {
              primaryMood: 'neutral',
              intensity: 0.5,
              secondaryEmotions: [],
              triggers: [],
              stability: 0.8,
              valence: 0,
              arousal: 0.3
            },
            recentMemories: [],
            currentSituation: 'casual conversation',
            conversationState: {
              topic: 'general',
              depth: 1,
              engagement: 0.7,
              lastActivity: new Date(),
              turnCount: 1,
              dominantEmotion: 'neutral',
              relationshipContext: {
                trust: 0.8,
                familiarity: 0.6,
                rapport: 0.7,
                tension: 0.1,
                recentInteractions: []
              }
            },
            contextWindow: {
              messages: mockMessageHistory,
              maxTokens: 4000,
              currentTokens: 150,
              keyPoints: ['Greeting exchange']
            }
          }
        }), 100))
      );

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.processingTime).toBeGreaterThanOrEqual(100);
    });
  });

  describe('Error Handling', () => {
    it('should handle validator errors', async () => {
      mockValidator.validateMessage.mockRejectedValue(new Error('Validation service error'));

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle sanitizer errors', async () => {
      mockSanitizer.sanitizeMessage.mockImplementation(() => {
        throw new Error('Sanitization error');
      });

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle router errors', async () => {
      mockRouter.routeMessage.mockRejectedValue(new Error('Routing error'));

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle context builder errors', async () => {
      mockContextBuilder.buildContext.mockRejectedValue(new Error('Context building error'));

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Processing Options', () => {
    it('should respect profanity filter settings', async () => {
      const options: ProcessingOptions = { profanityFilterEnabled: false };

      await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(mockValidator.validateMessage).toHaveBeenCalledWith(
        mockMessage,
        expect.objectContaining({ profanityFilterEnabled: false })
      );
    });

    it('should handle fallback on error option', async () => {
      mockValidator.validateMessage.mockResolvedValue({
        isValid: false,
        errors: ['Validation failed'],
        warnings: []
      });

      const options: ProcessingOptions = { fallbackOnError: true };

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      // Should continue processing despite validation failure
      expect(mockSanitizer.sanitizeMessage).toHaveBeenCalled();
    });

    it('should handle max retries option', async () => {
      mockAIService.generateCharacterResponse.mockRejectedValue(new Error('Service error'));

      const options: ProcessingOptions = { maxRetries: 3 };

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory,
        options
      );

      expect(result.success).toBe(false);
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complex multi-turn conversation', async () => {
      const complexHistory = Array.from({ length: 10 }, (_, i) => ({
        ...mockMessage,
        id: `msg-${i}`,
        content: `Message ${i}`,
        timestamp: new Date(Date.now() - (10 - i) * 60000)
      }));

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        complexHistory
      );

      expect(result.success).toBe(true);
    });

    it('should handle messages with special characters', async () => {
      const specialMessage = {
        ...mockMessage,
        content: 'Hello! How are you? 😊 @user #hashtag https://example.com'
      };

      mockSanitizer.sanitizeMessage.mockReturnValue({
        originalContent: specialMessage.content,
        sanitizedContent: 'Hello! How are you? [EMOJI] @user #hashtag [URL]',
        changes: ['Removed emoji', 'Sanitized URL'],
        warnings: []
      });

      const result = await processor.processMessage(
        specialMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(true);
      expect(result.sanitization!.changes).toContain('Removed emoji');
    });

    it('should handle very long messages', async () => {
      const longContent = 'A'.repeat(1500);
      const longMessage = { ...mockMessage, content: longContent };

      const result = await processor.processMessage(
        longMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.success).toBe(true);
    });
  });

  describe('Performance and Metrics', () => {
    it('should track processing time accurately', async () => {
      const startTime = Date.now();

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      const endTime = Date.now();
      const actualDuration = endTime - startTime;

      expect(result.processingTime).toBeGreaterThanOrEqual(0);
      expect(result.processingTime).toBeLessThanOrEqual(actualDuration + 10); // Allow small margin
    });

    it('should collect warnings from all pipeline stages', async () => {
      mockValidator.validateMessage.mockResolvedValue({
        isValid: true,
        errors: [],
        warnings: ['Validation warning']
      });

      mockSanitizer.sanitizeMessage.mockReturnValue({
        originalContent: mockMessage.content,
        sanitizedContent: mockMessage.content,
        changes: [],
        warnings: ['Sanitization warning']
      });

      const result = await processor.processMessage(
        mockMessage,
        mockCharacter,
        mockConversation,
        mockMessageHistory
      );

      expect(result.warnings).toContain('Validation warning');
      expect(result.warnings).toContain('Sanitization warning');
    });
  });

  describe('Health Check', () => {
    it('should perform health check successfully', async () => {
      mockAIService.testConnection = jest.fn().mockResolvedValue(true);

      const health = await processor.healthCheck();

      expect(health.status).toBe('healthy');
      expect(health.services.ai).toBe(true);
      expect(health.errors).toHaveLength(0);
    });

    it('should report unhealthy status when AI service fails', async () => {
      mockAIService.testConnection = jest.fn().mockRejectedValue(new Error('Connection failed'));

      const health = await processor.healthCheck();

      expect(health.status).toBe('unhealthy');
      expect(health.services.ai).toBe(false);
      expect(health.errors).toContain('AI service unavailable');
    });
  });

  describe('Processing Statistics', () => {
    it('should return processing statistics', () => {
      const stats = processor.getProcessingStats();

      expect(stats).toHaveProperty('totalProcessed');
      expect(stats).toHaveProperty('averageProcessingTime');
      expect(stats).toHaveProperty('successRate');
      expect(stats).toHaveProperty('commonErrors');
      expect(stats).toHaveProperty('serviceUsage');
    });
  });
});