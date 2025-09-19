import { MessageProcessor, ProcessingOptions, ProcessingResult } from '../../services/MessageProcessor';
import { MessageValidator, ValidationResult, ValidationOptions } from '../../services/MessageValidator';
import { MessageSanitizer, SanitizationResult, SanitizationOptions } from '../../services/MessageSanitizer';
import { MessageRouter, RoutingDecision, RoutingContext } from '../../services/MessageRouter';
import { Character, ChatMessage, Conversation, ChatContext, EmotionalState } from '../../types';

// Mock dependencies
jest.mock('../../services/AIService');
jest.mock('../../services/ConversationContextBuilder');

describe('Message Processing Pipeline Integration Tests', () => {
  let messageProcessor: MessageProcessor;
  let messageValidator: MessageValidator;
  let messageSanitizer: MessageSanitizer;
  let messageRouter: MessageRouter;

  const mockCharacter: Character = {
    id: 'char-1',
    userId: 'user-1',
    name: 'Alex Chen',
    age: 28,
    gender: 'male',
    personality: {
      traits: { openness: 0.8, extraversion: 0.7, agreeableness: 0.6, conscientiousness: 0.8, neuroticism: 0.3 },
      values: ['creativity', 'authenticity', 'growth'],
      motivations: ['building meaningful connections', 'exploring new ideas'],
      fears: ['being misunderstood', 'failure'],
      goals: ['career success', 'personal relationships']
    },
    physical: {
      height: 175,
      weight: 70,
      build: 'mesomorph',
      hair: { color: 'black', style: 'short', length: 'short' },
      eyes: { color: 'brown', shape: 'almond' },
      skin: { tone: 'medium', type: 'normal' },
      measurements: { chest: 95, waist: 80, hips: 90, arm: 30, thigh: 55, calf: 38 },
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
    characterId: mockCharacter.id,
    userId: 'user-1',
    title: 'Test Conversation',
    startedAt: new Date(),
    lastMessageAt: new Date(),
    messageCount: 0,
    status: 'active',
    tags: [],
    participants: [{
      userId: 'user-1',
      role: 'owner',
      joinedAt: new Date(),
      lastSeenAt: new Date()
    }],
    metadata: {
      totalTokens: 0,
      averageResponseTime: 0,
      dominantTopics: [],
      emotionalArc: [],
      memoryReferences: [],
      relationshipChanges: []
    }
  };

  const mockMessage: Omit<ChatMessage, 'id'> = {
    conversationId: mockConversation.id,
    characterId: mockCharacter.id,
    userId: 'user-1',
    content: 'Hello! How are you doing today?',
    sender: 'user',
    messageType: 'text',
    timestamp: new Date(),
    context: {
      personality: mockCharacter.personality,
      emotionalState: {
        primaryMood: 'curious',
        intensity: 0.6,
        secondaryEmotions: ['interested'],
        triggers: ['new conversation'],
        stability: 0.8,
        valence: 0.3,
        arousal: 0.4
      },
      recentMemories: [],
      currentSituation: 'starting a conversation',
      conversationState: {
        topic: 'general',
        depth: 1,
        engagement: 0.7,
        lastActivity: new Date(),
        turnCount: 1,
        dominantEmotion: 'curious',
        relationshipContext: {
          trust: 0.5,
          familiarity: 0.2,
          rapport: 0.4,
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
      processingTime: 120,
      confidence: 0.9,
      tokensUsed: 15,
      modelUsed: 'test-model',
      personalityInfluence: { openness: 0.8, extraversion: 0.7 },
      memoryInfluence: [],
      emotionalTriggers: ['greeting'],
      decisionFactors: []
    }
  };

  beforeEach(() => {
    // Create individual services for testing
    messageValidator = new MessageValidator(true);
    messageSanitizer = new MessageSanitizer();
    messageRouter = new MessageRouter();

    // Create message processor with mocked dependencies
    messageProcessor = new MessageProcessor(
      messageValidator,
      messageSanitizer,
      messageRouter
    );
  });

  describe('MessageValidator Integration', () => {
    it('should validate messages with default options', async () => {
      const message: ChatMessage = { ...mockMessage, id: 'msg-1' };

      const result: ValidationResult = await messageValidator.validateMessage(message);

      expect(result).toBeDefined();
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    it('should reject messages that are too long', async () => {
      const longContent = 'a'.repeat(3000);
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: longContent
      };

      const result: ValidationResult = await messageValidator.validateMessage(message);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message exceeds maximum length of 2000 characters');
    });

    it('should reject empty messages', async () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: ''
      };

      const result: ValidationResult = await messageValidator.validateMessage(message);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message content is required');
    });

    it('should detect and filter profanity', async () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'This message contains some bad words like shit and fuck'
      };

      const result: ValidationResult = await messageValidator.validateMessage(message);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.sanitizedMessage).toBeDefined();
    });

    it('should handle rate limiting', async () => {
      const options: ValidationOptions = {
        rateLimit: {
          maxMessages: 2,
          timeWindow: 1000 // 1 second
        }
      };

      // Send messages rapidly
      const message: ChatMessage = { ...mockMessage, id: 'msg-1' };

      const result1 = await messageValidator.validateMessage(message, options);
      const result2 = await messageValidator.validateMessage(message, options);
      const result3 = await messageValidator.validateMessage(message, options);

      expect(result1.isValid).toBe(true);
      expect(result2.isValid).toBe(true);
      expect(result3.isValid).toBe(false); // Should be rate limited
    });

    it('should validate different message types', async () => {
      const textMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        messageType: 'text'
      };

      const actionMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-2',
        messageType: 'action',
        content: '*waves hello*'
      };

      const textResult = await messageValidator.validateMessage(textMessage);
      const actionResult = await messageValidator.validateMessage(actionMessage);

      expect(textResult.isValid).toBe(true);
      expect(actionResult.isValid).toBe(true);
    });
  });

  describe('MessageSanitizer Integration', () => {
    it('should sanitize HTML content', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello <script>alert("xss")</script> world!'
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message);

      expect(result.originalContent).toBe('Hello <script>alert("xss")</script> world!');
      expect(result.sanitizedContent).toBe('Hello alert("xss") world!');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should normalize whitespace', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello   world!\n\n\nHow are you?'
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        normalizeWhitespace: true
      });

      expect(result.sanitizedContent).toBe('Hello world! How are you?');
      expect(result.changes).toContain('Normalized whitespace');
    });

    it('should handle control characters', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello\x00world\x01test'
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        removeControlChars: true
      });

      expect(result.sanitizedContent).toBe('Helloworldtest');
      expect(result.changes).toContain('Removed control characters');
    });

    it('should normalize unicode characters', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello w̶o̶r̶l̶d̶!' // Using combining characters
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        normalizeUnicode: true
      });

      expect(result.changes).toContain('Normalized Unicode characters');
    });

    it('should handle excessive punctuation', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello world!!!!????'
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        removeExcessivePunctuation: true
      });

      expect(result.sanitizedContent).toBe('Hello world!?');
      expect(result.changes).toContain('Removed excessive punctuation');
    });

    it('should preserve allowed HTML tags when configured', () => {
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello <b>world</b> and <i>test</i>!'
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        allowedHtmlTags: ['b', 'i']
      });

      expect(result.sanitizedContent).toBe('Hello <b>world</b> and <i>test</i>!');
      expect(result.changes).toHaveLength(0);
    });

    it('should handle long lines', () => {
      const longLine = 'a'.repeat(300);
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: longLine
      };

      const result: SanitizationResult = messageSanitizer.sanitizeMessage(message, {
        maxLineLength: 200
      });

      expect(result.warnings).toContain('Line exceeds maximum length');
    });
  });

  describe('MessageRouter Integration', () => {
    it('should route messages based on character personality', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const context: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory: []
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision).toBeDefined();
      expect(decision.service).toBeDefined();
      expect(decision.priority).toBeGreaterThanOrEqual(0);
      expect(decision.priority).toBeLessThanOrEqual(1);
      expect(decision.reasoning).toBeDefined();
      expect(decision.fallbackServices).toBeDefined();
    });

    it('should prefer Ollama for creative characters', async () => {
      const creativeCharacter = {
        ...mockCharacter,
        personality: {
          ...mockCharacter.personality,
          traits: { ...mockCharacter.personality.traits, openness: 0.9, creativity: 0.8 }
        }
      };

      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const context: RoutingContext = {
        character: creativeCharacter,
        conversation: mockConversation,
        messageHistory: []
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision.service).toBe('ollama');
      expect(decision.priority).toBeGreaterThan(0.5);
    });

    it('should consider user preferences', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const context: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory: [],
        userPreferences: {
          preferredService: 'anthropic',
          responseSpeed: 'quality'
        }
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision.service).toBe('anthropic');
    });

    it('should handle system load considerations', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const context: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory: [],
        systemLoad: {
          ollamaAvailable: false,
          openaiQuotaRemaining: 1000,
          anthropicQuotaRemaining: 0
        }
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision.service).toBe('openai');
      expect(decision.fallbackServices).not.toContain('anthropic');
    });

    it('should provide fallback services', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const context: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory: []
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision.fallbackServices).toHaveLength(2);
      expect(decision.fallbackServices).toContain('fallback');
    });

    it('should consider conversation history', async () => {
      const messageHistory: ChatMessage[] = [
        { ...mockMessage, id: 'msg-1', content: 'Complex technical question' },
        { ...mockMessage, id: 'msg-2', content: 'More technical details' }
      ];

      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-3' };
      const context: RoutingContext = {
        character: mockCharacter,
        conversation: mockConversation,
        messageHistory
      };

      const decision: RoutingDecision = await messageRouter.routeMessage(messageWithId, context);

      expect(decision.reasoning.some(reason =>
        reason.includes('conversation') || reason.includes('history')
      )).toBe(true);
    });
  });

  describe('MessageProcessor Integration', () => {
    it('should process messages with all pipeline steps', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        includeMetadata: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithId,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.message).toBeDefined();
      expect(result.validation).toBeDefined();
      expect(result.sanitization).toBeDefined();
      expect(result.routing).toBeDefined();
      expect(result.processingTime).toBeGreaterThan(0);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle validation failures gracefully', async () => {
      const invalidMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: '' // Empty content should fail validation
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        fallbackOnError: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        invalidMessage,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.validation!.isValid).toBe(false);
    });

    it('should skip optional processing steps', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const options: ProcessingOptions = {
        validate: false,
        sanitize: false,
        route: false,
        includeMetadata: false
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithId,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.success).toBe(true);
      expect(result.validation).toBeUndefined();
      expect(result.sanitization).toBeUndefined();
      expect(result.routing).toBeUndefined();
    });

    it('should handle sanitization changes', async () => {
      const messageWithHtml: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Hello <b>world</b>!'
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithHtml,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.success).toBe(true);
      expect(result.sanitization!.changes).toContain('Removed HTML tags');
      expect(result.message.content).toBe('Hello world!');
    });

    it('should integrate routing decisions', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithId,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.routing).toBeDefined();
      expect(result.routing!.service).toBeDefined();
      expect(result.routing!.priority).toBeGreaterThanOrEqual(0);
      expect(result.routing!.priority).toBeLessThanOrEqual(1);
    });

    it('should handle processing errors with fallback', async () => {
      // Create a message that will trigger warnings but not hard errors
      const problematicMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'This is a message with excessive punctuation!!!! And it contains spam-like patterns with repeated text repeated text repeated text repeated text.'
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        fallbackOnError: true,
        maxRetries: 2
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        problematicMessage,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      // Should still succeed due to fallback handling
      expect(result.success).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should measure processing performance', async () => {
      const messageWithId: ChatMessage = { ...mockMessage, id: 'msg-1' };
      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        includeMetadata: true
      };

      const startTime = Date.now();
      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithId,
        mockCharacter,
        mockConversation,
        [],
        options
      );
      const endTime = Date.now();

      expect(result.processingTime).toBeGreaterThan(0);
      expect(result.processingTime).toBeLessThanOrEqual(endTime - startTime + 10); // Allow small margin
    });
  });

  describe('Pipeline Integration and Error Handling', () => {
    it('should handle partial pipeline failures', async () => {
      // Create a message that passes validation but fails sanitization
      const messageWithBadContent: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: 'Valid content but with <script>bad</script> tags'
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        messageWithBadContent,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.success).toBe(true);
      expect(result.validation!.isValid).toBe(true);
      expect(result.sanitization!.changes.length).toBeGreaterThan(0);
      expect(result.routing).toBeDefined();
    });

    it('should maintain message integrity through pipeline', async () => {
      const originalContent = 'Hello world!';
      const message: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: originalContent
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        message,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.message.content).toBe(originalContent);
      expect(result.message.sender).toBe('user');
      expect(result.message.messageType).toBe('text');
      expect(result.message.conversationId).toBe(mockConversation.id);
    });

    it('should handle concurrent message processing', async () => {
      const messages: ChatMessage[] = [
        { ...mockMessage, id: 'msg-1', content: 'Message 1' },
        { ...mockMessage, id: 'msg-2', content: 'Message 2' },
        { ...mockMessage, id: 'msg-3', content: 'Message 3' }
      ];

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true
      };

      const promises = messages.map(msg =>
        messageProcessor.processMessage(msg, mockCharacter, mockConversation, [], options)
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(3);
      results.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.processingTime).toBeGreaterThan(0);
      });
    });

    it('should provide comprehensive error reporting', async () => {
      const invalidMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-1',
        content: '', // Empty content
        messageType: 'invalid' as any // Invalid type
      };

      const options: ProcessingOptions = {
        validate: true,
        sanitize: true,
        route: true,
        fallbackOnError: false
      };

      const result: ProcessingResult = await messageProcessor.processMessage(
        invalidMessage,
        mockCharacter,
        mockConversation,
        [],
        options
      );

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.processingTime).toBeGreaterThan(0);
    });
  });
});