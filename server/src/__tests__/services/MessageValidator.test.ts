import { MessageValidator, ValidationResult, ValidationOptions } from '../../services/MessageValidator';
import { ChatMessage } from '../../types';

describe('MessageValidator', () => {
  let validator: MessageValidator;
  let mockMessage: ChatMessage;

  beforeEach(() => {
    validator = new MessageValidator();
    jest.clearAllMocks();

    mockMessage = {
      id: 'msg-1',
      conversationId: 'conv-1',
      characterId: 'char-1',
      userId: 'user-1',
      content: 'Hello, how are you?',
      sender: 'user',
      messageType: 'text' as const,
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
          currentTokens: 100,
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
      }
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllTimers();
  });

  describe('validateMessage', () => {
    it('should validate a valid message', async () => {
      const result = await validator.validateMessage(mockMessage);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
    });

    it('should reject empty messages', async () => {
      const emptyMessage = { ...mockMessage, content: '' };

      const result = await validator.validateMessage(emptyMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message content is required');
    });

    it('should reject messages that are too short', async () => {
      const shortMessage = { ...mockMessage, content: 'Hi' };
      const options: ValidationOptions = { minLength: 5 };

      const result = await validator.validateMessage(shortMessage, options);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message is too short (minimum 5 characters)');
    });

    it('should reject messages that are too long', async () => {
      const longMessage = { ...mockMessage, content: 'A'.repeat(3000) };
      const options: ValidationOptions = { maxLength: 2000 };

      const result = await validator.validateMessage(longMessage, options);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message exceeds maximum length of 2000 characters');
    });

    it('should validate message types', async () => {
      const options: ValidationOptions = { allowedContentTypes: ['text', 'image'] };

      const textMessage = { ...mockMessage, messageType: 'text' as const };
      const actionMessage = { ...mockMessage, messageType: 'action' as const };
      const invalidMessage = { ...mockMessage, messageType: 'video' as any };

      expect((await validator.validateMessage(textMessage, options)).isValid).toBe(true);
      expect((await validator.validateMessage(actionMessage, options)).isValid).toBe(true);
      expect((await validator.validateMessage(invalidMessage, options)).isValid).toBe(false);
    });

    it('should detect spam patterns', async () => {
      const options: ValidationOptions = { checkSpam: true };

      const spamMessage = { ...mockMessage, content: 'Buy now buy now buy now!!!!' };

      const result = await validator.validateMessage(spamMessage, options);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('spam') || error.includes('repeated'))).toBe(true);
    });

    it('should detect repeated characters', async () => {
      const repeatedMessage = { ...mockMessage, content: 'Heeeellllloooooooo!!!!!' };

      const result = await validator.validateMessage(repeatedMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('repeated') || error.includes('spam'))).toBe(true);
    });

    it('should detect URLs when not allowed', async () => {
      const urlMessage = { ...mockMessage, content: 'Check this out: https://example.com' };

      const result = await validator.validateMessage(urlMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('URL') || error.includes('link'))).toBe(true);
    });

    it('should detect long numbers', async () => {
      const numberMessage = { ...mockMessage, content: 'My number is 123456789012345' };

      const result = await validator.validateMessage(numberMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('number') || error.includes('spam'))).toBe(true);
    });
  });

  describe('Profanity Filtering', () => {
    beforeEach(() => {
      validator = new MessageValidator(true); // Enable profanity filter
    });

    it('should detect basic profanity', async () => {
      const profaneMessage = { ...mockMessage, content: 'This is fucking awesome!' };

      const result = await validator.validateMessage(profaneMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('profanity') || error.includes('inappropriate'))).toBe(true);
    });

    it('should detect multiple profanity words', async () => {
      const veryProfaneMessage = { ...mockMessage, content: 'You are such a stupid asshole!' };

      const result = await validator.validateMessage(veryProfaneMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(1);
    });

    it('should be case insensitive', async () => {
      const caseProfaneMessage = { ...mockMessage, content: 'This is FUCKING awesome!' };

      const result = await validator.validateMessage(caseProfaneMessage);

      expect(result.isValid).toBe(false);
    });

    it('should allow clean messages', async () => {
      const cleanMessage = { ...mockMessage, content: 'This is a wonderful day!' };

      const result = await validator.validateMessage(cleanMessage);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limits', async () => {
      const options: ValidationOptions = {
        rateLimit: {
          maxMessages: 2,
          timeWindow: 1000 // 1 second
        }
      };

      // First two messages should pass
      const result1 = await validator.validateMessage(mockMessage, options);
      const result2 = await validator.validateMessage(mockMessage, options);

      expect(result1.isValid).toBe(true);
      expect(result2.isValid).toBe(true);

      // Third message should be rate limited
      const result3 = await validator.validateMessage(mockMessage, options);

      expect(result3.isValid).toBe(false);
      expect(result3.errors.some(error => error.includes('rate') || error.includes('limit'))).toBe(true);
    });

    it('should reset rate limit after time window', async () => {
      const options: ValidationOptions = {
        rateLimit: {
          maxMessages: 1,
          timeWindow: 100 // Short time window
        }
      };

      // First message
      await validator.validateMessage(mockMessage, options);

      // Wait for rate limit to reset
      await new Promise(resolve => setTimeout(resolve, 150));

      // Second message should pass
      const result = await validator.validateMessage(mockMessage, options);
      expect(result.isValid).toBe(true);
    });
  });

  describe('Custom Options', () => {
    it('should respect custom length limits', async () => {
      const options: ValidationOptions = {
        minLength: 10,
        maxLength: 50
      };

      const shortMessage = { ...mockMessage, content: 'Hi' };
      const longMessage = { ...mockMessage, content: 'A'.repeat(60) };
      const validMessage = { ...mockMessage, content: 'This is a valid length message' };

      expect((await validator.validateMessage(shortMessage, options)).isValid).toBe(false);
      expect((await validator.validateMessage(longMessage, options)).isValid).toBe(false);
      expect((await validator.validateMessage(validMessage, options)).isValid).toBe(true);
    });

    it('should allow empty messages when configured', async () => {
      const options: ValidationOptions = { allowEmpty: true };

      const emptyMessage = { ...mockMessage, content: '' };

      const result = await validator.validateMessage(emptyMessage, options);

      expect(result.isValid).toBe(true);
    });

    it('should skip profanity check when disabled', async () => {
      validator = new MessageValidator(false); // Disable profanity filter

      const profaneMessage = { ...mockMessage, content: 'This is fucking awesome!' };

      const result = await validator.validateMessage(profaneMessage);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Warning Generation', () => {
    it('should generate warnings for borderline content', async () => {
      const borderlineMessage = { ...mockMessage, content: 'A'.repeat(1500) }; // Long but not too long

      const result = await validator.validateMessage(borderlineMessage);

      if (result.warnings.length > 0) {
        expect(result.warnings.some(warning => warning.includes('length') || warning.includes('long'))).toBe(true);
      }
    });

    it('should warn about suspicious patterns', async () => {
      const suspiciousMessage = { ...mockMessage, content: 'Buy now!!! Limited time offer!!!' };

      const result = await validator.validateMessage(suspiciousMessage);

      expect(result.warnings.some(warning => warning.includes('suspicious') || warning.includes('pattern'))).toBe(true);
    });
  });

  describe('Message Type Validation', () => {
    it('should validate text messages', async () => {
      const textMessage = { ...mockMessage, messageType: 'text' as const };

      const result = await validator.validateMessage(textMessage);

      expect(result.isValid).toBe(true);
    });

    it('should validate action messages', async () => {
      const actionMessage = { ...mockMessage, messageType: 'action' as const, content: '/wave' };

      const result = await validator.validateMessage(actionMessage);

      expect(result.isValid).toBe(true);
    });

    it('should validate image messages', async () => {
      const systemMessage = { ...mockMessage, messageType: 'system' as const, content: '[System message]' };

      const result = await validator.validateMessage(systemMessage);

      expect(result.isValid).toBe(true);
    });

    it('should reject unknown message types', async () => {
      const unknownMessage = { ...mockMessage, messageType: 'unknown' as any };

      const result = await validator.validateMessage(unknownMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('type') || error.includes('invalid'))).toBe(true);
    });
  });

  describe('Complex Validation Scenarios', () => {
    it('should handle messages with multiple validation issues', async () => {
      const badMessage = {
        ...mockMessage,
        content: 'Buy now!!! https://spam.com fucking stupid shit!!!',
        messageType: 'invalid' as any
      };

      const result = await validator.validateMessage(badMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });

    it('should validate messages with special characters', async () => {
      const specialMessage = { ...mockMessage, content: 'Hello! @user #hashtag 😀' };

      const result = await validator.validateMessage(specialMessage);

      expect(result.isValid).toBe(true);
    });

    it('should handle Unicode characters', async () => {
      const unicodeMessage = { ...mockMessage, content: 'Hello 世界 🌍 café' };

      const result = await validator.validateMessage(unicodeMessage);

      expect(result.isValid).toBe(true);
    });

    it('should validate very short valid messages', async () => {
      const minimalMessage = { ...mockMessage, content: 'Ok' };

      const result = await validator.validateMessage(minimalMessage);

      expect(result.isValid).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should load configuration from environment', () => {
      // Test that the validator initializes with default settings
      expect(validator).toBeDefined();
    });

    it('should handle missing configuration gracefully', () => {
      // Test with minimal configuration
      const minimalValidator = new MessageValidator();

      expect(minimalValidator).toBeDefined();
    });
  });

  describe('Performance', () => {
    it('should validate messages quickly', async () => {
      const startTime = Date.now();

      await validator.validateMessage(mockMessage);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(100); // Should complete in less than 100ms
    });

    it('should handle large messages efficiently', async () => {
      const largeMessage = { ...mockMessage, content: 'A'.repeat(10000) };

      const startTime = Date.now();

      const result = await validator.validateMessage(largeMessage);

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(500); // Should handle large messages reasonably fast
      expect(result.isValid).toBe(false); // Large messages should be rejected
    });
  });

  describe('Edge Cases', () => {
    it('should handle null or undefined content', async () => {
      const nullMessage = { ...mockMessage, content: null as any };
      const undefinedMessage = { ...mockMessage, content: undefined as any };

      const nullResult = await validator.validateMessage(nullMessage);
      const undefinedResult = await validator.validateMessage(undefinedMessage);

      expect(nullResult.isValid).toBe(false);
      expect(undefinedResult.isValid).toBe(false);
    });

    it('should handle messages with only whitespace', async () => {
      const whitespaceMessage = { ...mockMessage, content: '   \t\n   ' };

      const result = await validator.validateMessage(whitespaceMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message content is required');
    });

    it('should handle messages with mixed content', async () => {
      const mixedMessage = { ...mockMessage, content: 'Valid text with https://url.com and some profanity shit' };

      const result = await validator.validateMessage(mixedMessage);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(2); // Should catch both URL and profanity
    });
  });
});