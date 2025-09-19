import { MessageSanitizer, SanitizationResult, SanitizationOptions } from '../../services/MessageSanitizer';
import { ChatMessage } from '../../types';

describe('MessageSanitizer', () => {
  let sanitizer: MessageSanitizer;
  let mockMessage: ChatMessage;

  beforeEach(() => {
    sanitizer = new MessageSanitizer();
    jest.clearAllMocks();

    mockMessage = {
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
   });

   describe('sanitizeMessage', () => {
    it('should sanitize message with default options', () => {
      const result = sanitizer.sanitizeMessage(mockMessage);

      expect(result).toBeDefined();
      expect(result.originalContent).toBe(mockMessage.content);
      expect(result.sanitizedContent).toBeDefined();
      expect(result.changes).toBeDefined();
      expect(result.warnings).toBeDefined();
    });

    it('should handle messages without changes', () => {
      const cleanMessage = { ...mockMessage, content: 'Hello world' };
      const result = sanitizer.sanitizeMessage(cleanMessage);

      expect(result.changes).toHaveLength(0);
      expect(result.warnings).toHaveLength(0);
      expect(result.sanitizedContent).toBe(cleanMessage.content);
    });

    it('should remove HTML tags when enabled', () => {
      const htmlMessage = { ...mockMessage, content: 'Hello <b>world</b> <script>alert("xss")</script>' };
      const options: SanitizationOptions = { removeHtml: true };

      const result = sanitizer.sanitizeMessage(htmlMessage, options);

      expect(result.sanitizedContent).toBe('Hello world alert("xss")');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should preserve HTML tags when disabled', () => {
      const htmlMessage = { ...mockMessage, content: 'Hello <b>world</b>' };
      const options: SanitizationOptions = { removeHtml: false };

      const result = sanitizer.sanitizeMessage(htmlMessage, options);

      expect(result.sanitizedContent).toBe('Hello <b>world</b>');
      expect(result.changes).toHaveLength(0);
    });

    it('should normalize whitespace', () => {
      const whitespaceMessage = { ...mockMessage, content: 'Hello   world\t\n  test' };
      const options: SanitizationOptions = { normalizeWhitespace: true };

      const result = sanitizer.sanitizeMessage(whitespaceMessage, options);

      expect(result.sanitizedContent).toBe('Hello world test');
      expect(result.changes).toContain('Normalized whitespace');
    });

    it('should remove control characters', () => {
      const controlMessage = { ...mockMessage, content: 'Hello\x00world\x01test' };
      const options: SanitizationOptions = { removeControlChars: true };

      const result = sanitizer.sanitizeMessage(controlMessage, options);

      expect(result.sanitizedContent).toBe('Helloworldtest');
      expect(result.changes).toContain('Removed control characters');
    });

    it('should normalize Unicode characters', () => {
      const unicodeMessage = { ...mockMessage, content: 'Hello w̶o̶r̶l̶d̶' };
      const options: SanitizationOptions = { normalizeUnicode: true };

      const result = sanitizer.sanitizeMessage(unicodeMessage, options);

      expect(result.sanitizedContent).toBe('Hello world');
      expect(result.changes).toContain('Normalized Unicode characters');
    });

    it('should handle excessive punctuation', () => {
      const punctuationMessage = { ...mockMessage, content: 'Hello world!!!???' };
      const options: SanitizationOptions = { removeExcessivePunctuation: true };

      const result = sanitizer.sanitizeMessage(punctuationMessage, options);

      expect(result.sanitizedContent).toBe('Hello world!?');
      expect(result.changes).toContain('Removed excessive punctuation');
    });

    it('should respect allowed HTML tags', () => {
      const htmlMessage = { ...mockMessage, content: 'Hello <b>world</b> <i>test</i> <script>bad</script>' };
      const options: SanitizationOptions = {
        removeHtml: true,
        allowedHtmlTags: ['b', 'i']
      };

      const result = sanitizer.sanitizeMessage(htmlMessage, options);

      expect(result.sanitizedContent).toBe('Hello <b>world</b> <i>test</i> bad');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should handle line length limits', () => {
      const longLineMessage = { ...mockMessage, content: 'A'.repeat(300) };
      const options: SanitizationOptions = { maxLineLength: 200 };

      const result = sanitizer.sanitizeMessage(longLineMessage, options);

      expect(result.sanitizedContent.length).toBeLessThanOrEqual(200);
      expect(result.changes).toContain('Limited line length');
    });
  });

  describe('HTML Removal', () => {
    it('should remove script tags', () => {
      const scriptMessage = { ...mockMessage, content: 'Hello <script>alert("xss")</script> world' };

      const result = sanitizer.sanitizeMessage(scriptMessage, { removeHtml: true });

      expect(result.sanitizedContent).toBe('Hello alert("xss") world');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should remove style tags', () => {
      const styleMessage = { ...mockMessage, content: 'Hello <style>body { color: red; }</style> world' };

      const result = sanitizer.sanitizeMessage(styleMessage, { removeHtml: true });

      expect(result.sanitizedContent).toBe('Hello body { color: red; } world');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should handle nested tags', () => {
      const nestedMessage = { ...mockMessage, content: 'Hello <b><i>world</i></b> test' };

      const result = sanitizer.sanitizeMessage(nestedMessage, { removeHtml: true });

      expect(result.sanitizedContent).toBe('Hello world test');
      expect(result.changes).toContain('Removed HTML tags');
    });

    it('should handle malformed HTML', () => {
      const malformedMessage = { ...mockMessage, content: 'Hello <b>world<i> test</b>' };

      const result = sanitizer.sanitizeMessage(malformedMessage, { removeHtml: true });

      expect(result.sanitizedContent).toBe('Hello world test');
      expect(result.changes).toContain('Removed HTML tags');
    });
  });

  describe('Whitespace Normalization', () => {
    it('should collapse multiple spaces', () => {
      const spacesMessage = { ...mockMessage, content: 'Hello   world' };

      const result = sanitizer.sanitizeMessage(spacesMessage, { normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('Hello world');
    });

    it('should convert tabs to spaces', () => {
      const tabMessage = { ...mockMessage, content: 'Hello\tworld' };

      const result = sanitizer.sanitizeMessage(tabMessage, { normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('Hello world');
    });

    it('should handle mixed whitespace', () => {
      const mixedMessage = { ...mockMessage, content: 'Hello \t \n world \r\n test' };

      const result = sanitizer.sanitizeMessage(mixedMessage, { normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('Hello world test');
    });

    it('should preserve single spaces', () => {
      const normalMessage = { ...mockMessage, content: 'Hello world' };

      const result = sanitizer.sanitizeMessage(normalMessage, { normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('Hello world');
    });
  });

  describe('Control Character Removal', () => {
    it('should remove null bytes', () => {
      const nullMessage = { ...mockMessage, content: 'Hello\x00world' };

      const result = sanitizer.sanitizeMessage(nullMessage, { removeControlChars: true });

      expect(result.sanitizedContent).toBe('Helloworld');
    });

    it('should remove other control characters', () => {
      const controlMessage = { ...mockMessage, content: 'Hello\x01\x02world\x03' };

      const result = sanitizer.sanitizeMessage(controlMessage, { removeControlChars: true });

      expect(result.sanitizedContent).toBe('Helloworld');
    });

    it('should preserve newlines and tabs when not control chars', () => {
      const newlineMessage = { ...mockMessage, content: 'Hello\nworld\t' };

      const result = sanitizer.sanitizeMessage(newlineMessage, { removeControlChars: true, normalizeWhitespace: false });

      expect(result.sanitizedContent).toBe('Hello\nworld\t');
    });
  });

  describe('Unicode Normalization', () => {
    it('should normalize combining characters', () => {
      const combiningMessage = { ...mockMessage, content: 'H̶e̶l̶l̶o̶ w̶o̶r̶l̶d̶' };

      const result = sanitizer.sanitizeMessage(combiningMessage, { normalizeUnicode: true });

      expect(result.sanitizedContent).toBe('Hello world');
    });

    it('should handle emoji sequences', () => {
      const emojiMessage = { ...mockMessage, content: 'Hello 👋 world 🌍' };

      const result = sanitizer.sanitizeMessage(emojiMessage, { normalizeUnicode: true });

      expect(result.sanitizedContent).toBe('Hello 👋 world 🌍');
    });

    it('should normalize different Unicode representations', () => {
      const unicodeMessage = { ...mockMessage, content: 'café' };

      const result = sanitizer.sanitizeMessage(unicodeMessage, { normalizeUnicode: true });

      expect(result.sanitizedContent).toBe('café');
    });
  });

  describe('Punctuation Handling', () => {
    it('should reduce multiple exclamation marks', () => {
      const excitedMessage = { ...mockMessage, content: 'Hello world!!!!!' };

      const result = sanitizer.sanitizeMessage(excitedMessage, { removeExcessivePunctuation: true });

      expect(result.sanitizedContent).toBe('Hello world!');
    });

    it('should reduce multiple question marks', () => {
      const questionMessage = { ...mockMessage, content: 'What????' };

      const result = sanitizer.sanitizeMessage(questionMessage, { removeExcessivePunctuation: true });

      expect(result.sanitizedContent).toBe('What?');
    });

    it('should handle mixed punctuation', () => {
      const mixedMessage = { ...mockMessage, content: 'Really?!?!?!' };

      const result = sanitizer.sanitizeMessage(mixedMessage, { removeExcessivePunctuation: true });

      expect(result.sanitizedContent).toBe('Really?!');
    });

    it('should preserve single punctuation', () => {
      const singleMessage = { ...mockMessage, content: 'Hello world!' };

      const result = sanitizer.sanitizeMessage(singleMessage, { removeExcessivePunctuation: true });

      expect(result.sanitizedContent).toBe('Hello world!');
    });
  });

  describe('Line Length Management', () => {
    it('should break long lines', () => {
      const longMessage = { ...mockMessage, content: 'A'.repeat(300) };
      const options: SanitizationOptions = { maxLineLength: 100 };

      const result = sanitizer.sanitizeMessage(longMessage, options);

      const lines = result.sanitizedContent.split('\n');
      expect(lines.every(line => line.length <= 100)).toBe(true);
      expect(result.changes).toContain('Limited line length');
    });

    it('should preserve existing line breaks', () => {
      const multilineMessage = { ...mockMessage, content: 'Line 1\nLine 2\nLine 3' };
      const options: SanitizationOptions = { maxLineLength: 50, preserveFormatting: true };

      const result = sanitizer.sanitizeMessage(multilineMessage, options);

      expect(result.sanitizedContent).toContain('\n');
    });
  });

  describe('Complex Scenarios', () => {
    it('should handle messages with multiple issues', () => {
      const complexMessage = {
        ...mockMessage,
        content: 'Hello <b>world</b>   test\t\n<script>bad</script>!!!'
      };

      const options: SanitizationOptions = {
        removeHtml: true,
        normalizeWhitespace: true,
        removeExcessivePunctuation: true
      };

      const result = sanitizer.sanitizeMessage(complexMessage, options);

      expect(result.changes.length).toBeGreaterThan(1);
      expect(result.sanitizedContent).toBe('Hello world test bad!');
    });

    it('should handle empty messages', () => {
      const emptyMessage = { ...mockMessage, content: '' };

      const result = sanitizer.sanitizeMessage(emptyMessage);

      expect(result.sanitizedContent).toBe('');
      expect(result.changes).toHaveLength(0);
    });

    it('should handle messages with only whitespace', () => {
      const whitespaceMessage = { ...mockMessage, content: '   \t\n  ' };

      const result = sanitizer.sanitizeMessage(whitespaceMessage, { normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('');
      expect(result.changes).toContain('Normalized whitespace');
    });

    it('should handle very long messages', () => {
      const veryLongMessage = { ...mockMessage, content: 'A'.repeat(10000) };

      const result = sanitizer.sanitizeMessage(veryLongMessage);

      expect(result.sanitizedContent).toBeDefined();
      expect(result.warnings).toHaveLength(0); // Should handle gracefully
    });
  });

  describe('Warning Generation', () => {
    it('should generate warnings for HTML removal', () => {
      const htmlMessage = { ...mockMessage, content: 'Hello <script>alert("xss")</script> world' };

      const result = sanitizer.sanitizeMessage(htmlMessage, { removeHtml: true });

      expect(result.warnings).toContain('HTML tags detected and removed');
    });

    it('should generate warnings for control characters', () => {
      const controlMessage = { ...mockMessage, content: 'Hello\x00world' };

      const result = sanitizer.sanitizeMessage(controlMessage, { removeControlChars: true });

      expect(result.warnings).toContain('Control characters detected and removed');
    });

    it('should generate warnings for excessive punctuation', () => {
      const punctuationMessage = { ...mockMessage, content: 'Hello!!!!' };

      const result = sanitizer.sanitizeMessage(punctuationMessage, { removeExcessivePunctuation: true });

      expect(result.warnings).toContain('Excessive punctuation detected and reduced');
    });

    it('should not generate warnings for clean messages', () => {
      const cleanMessage = { ...mockMessage, content: 'Hello world' };

      const result = sanitizer.sanitizeMessage(cleanMessage);

      expect(result.warnings).toHaveLength(0);
    });
  });

  describe('Preserve Formatting Option', () => {
    it('should preserve formatting when enabled', () => {
      const formattedMessage = { ...mockMessage, content: 'Hello\n\nWorld\n\nTest' };

      const result = sanitizer.sanitizeMessage(formattedMessage, { preserveFormatting: true });

      expect(result.sanitizedContent).toBe('Hello\n\nWorld\n\nTest');
    });

    it('should not preserve formatting when disabled', () => {
      const formattedMessage = { ...mockMessage, content: 'Hello\n\nWorld' };

      const result = sanitizer.sanitizeMessage(formattedMessage, { preserveFormatting: false, normalizeWhitespace: true });

      expect(result.sanitizedContent).toBe('Hello World');
    });
  });
});