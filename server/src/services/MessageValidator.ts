import { ChatMessage } from '../types';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  sanitizedMessage?: string;
}

export interface ValidationOptions {
  maxLength?: number;
  minLength?: number;
  allowEmpty?: boolean;
  checkProfanity?: boolean;
  checkSpam?: boolean;
  allowedContentTypes?: string[];
  rateLimit?: {
    maxMessages: number;
    timeWindow: number; // in milliseconds
  };
  profanityFilterEnabled?: boolean; // New option to enable/disable profanity filtering
}

export class MessageValidator {
  constructor(profanityFilterEnabled?: boolean) {
    // If explicitly provided, use the parameter; otherwise configure from environment
    if (profanityFilterEnabled !== undefined) {
      this.profanityFilterEnabled = profanityFilterEnabled;
    } else {
      // Configure from environment on initialization
      this.configureFromEnvironment();
    }
  }
  private readonly DEFAULT_MAX_LENGTH = 2000;
  private readonly DEFAULT_MIN_LENGTH = 1;
  private readonly SPAM_PATTERNS = [
    /(\w)\1{4,}/g, // Repeated characters (5+ in a row)
    /(.)\1{10,}/g, // Repeated patterns (11+ in a row)
    /\b(?:https?|ftp):\/\/[^\s]+/g, // URLs (if not allowed)
    /\b\d{10,}\b/g, // Long numbers (10+ digits)
    /\b(\w+\s+\w+)\s+\1/gi, // Repeated phrases like "buy now buy now"
  ];

  private readonly PROFANITY_WORDS = [
    // Basic profanity list - in production, use a comprehensive database
    // For now, keeping it minimal to avoid false positives in testing
    'damn', 'hell', 'crap', 'stupid', 'idiot', 'moron', 'shit', 'fuck', 'fucking', 'ass', 'bitch'
  ];

  // Configuration for profanity filtering
  private profanityFilterEnabled: boolean = true;

  /**
    * Validate a message with comprehensive checks
    */
  async validateMessage(
    message: ChatMessage,
    options: ValidationOptions = {}
  ): Promise<ValidationResult> {
    // Update profanity filter setting if provided
    if (options.profanityFilterEnabled !== undefined) {
      this.profanityFilterEnabled = options.profanityFilterEnabled;
    }
    const errors: string[] = [];
    const warnings: string[] = [];
    let sanitizedMessage = message.content;

    // Basic validation
    const basicResult = this.validateBasic(message, options);
    errors.push(...basicResult.errors);
    warnings.push(...basicResult.warnings);

    // Content validation
    if (options.checkProfanity !== false && this.profanityFilterEnabled) {
      const profanityResult = this.checkProfanity(message.content);
      if (profanityResult.hasProfanity) {
        errors.push('Message contains inappropriate content');
      }
    }

    // Spam detection
    if (options.checkSpam !== false) {
      const spamResult = this.checkSpam(message.content);
      if (spamResult.isSpam) {
        errors.push('Message contains spam patterns');
      }
    }

    // Length validation
    const lengthResult = this.validateLength(message.content, options);
    errors.push(...lengthResult.errors);
    warnings.push(...lengthResult.warnings);

    // Content type validation
    const contentTypeResult = this.validateContentType(message.content, options.allowedContentTypes || []);
    errors.push(...contentTypeResult.errors);
    warnings.push(...contentTypeResult.warnings);

    // Rate limiting
    if (options.rateLimit) {
      const rateLimitResult = await this.checkRateLimit(message.userId, options);
      if (!rateLimitResult.allowed) {
        errors.push('Rate limit exceeded');
      }
    }

    // Sanitization
    sanitizedMessage = this.sanitizeContent(message.content);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      sanitizedMessage
    };
  }

  /**
   * Validate basic message properties
   */
  private validateBasic(message: ChatMessage, options: ValidationOptions): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required fields
    if (!message.content && !options.allowEmpty) {
      errors.push('Message content is required');
    }

    // Check for whitespace-only messages
    if (message.content && message.content.trim().length === 0 && !options.allowEmpty) {
      errors.push('Message content is required');
    }

    if (!message.sender) {
      errors.push('Message sender is required');
    }

    if (!message.characterId) {
      errors.push('Character ID is required');
    }

    if (!message.conversationId) {
      errors.push('Conversation ID is required');
    }

    // Validate sender type
    if (!['user', 'character', 'system'].includes(message.sender)) {
      errors.push('Invalid message sender type');
    }

    // Validate message type
    const validTypes = ['text', 'action', 'thought', 'memory', 'emotion', 'decision', 'system'];
    if (!validTypes.includes(message.messageType)) {
      errors.push('Invalid message type');
    }

    // Check timestamp
    if (!message.timestamp || isNaN(message.timestamp.getTime())) {
      errors.push('Valid timestamp is required');
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Validate message length
   */
  private validateLength(content: string, options: ValidationOptions): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Handle null/undefined content
    if (!content) {
      return { isValid: true, errors, warnings };  // Will be caught by basic validation
    }

    const maxLength = options.maxLength || this.DEFAULT_MAX_LENGTH;
    const minLength = options.minLength || this.DEFAULT_MIN_LENGTH;

    if (content.length > maxLength) {
      errors.push(`Message exceeds maximum length of ${maxLength} characters`);
    }

    if (content.length < minLength && content.trim().length > 0) {
      errors.push(`Message is too short (minimum ${minLength} characters)`);
    }

    // Warning for very long messages
    if (content.length > maxLength * 0.8) {
      warnings.push('Message is approaching maximum length');
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Check for profanity in message content
   */
  private checkProfanity(content: string): { hasProfanity: boolean; words: string[] } {
    if (!content || typeof content !== 'string') {
      return { hasProfanity: false, words: [] };
    }

    const lowerContent = content.toLowerCase();
    const foundWords: string[] = [];

    for (const word of this.PROFANITY_WORDS) {
      // Use word boundaries to prevent false positives like "hell" in "Hello"
      const regex = new RegExp(`\\b${word}\\b`, 'i');
      if (regex.test(content)) {
        foundWords.push(word);
      }
    }

    return {
      hasProfanity: foundWords.length > 0,
      words: foundWords
    };
  }

  /**
   * Check for spam patterns in message content
   */
  private checkSpam(content: string): { isSpam: boolean; patterns: string[] } {
    if (!content || typeof content !== 'string') {
      return { isSpam: false, patterns: [] };
    }

    const foundPatterns: string[] = [];

    for (const pattern of this.SPAM_PATTERNS) {
      // Reset regex lastIndex to avoid issues with global flag
      pattern.lastIndex = 0;
      if (pattern.test(content)) {
        foundPatterns.push(pattern.source);
      }
    }

    return {
      isSpam: foundPatterns.length > 0,
      patterns: foundPatterns
    };
  }

  /**
   * Validate content type (text, emoji, etc.)
   */
  private validateContentType(content: string, allowedTypes: string[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Handle null/undefined content
    if (!content || typeof content !== 'string') {
      return { isValid: true, errors, warnings };  // Will be caught by basic validation
    }

    // Check for URLs if not allowed
    if (!allowedTypes.includes('url') && /\b(?:https?|ftp):\/\/[^\s]+/gi.test(content)) {
      errors.push('URLs are not allowed in messages');
    }

    // Detect suspicious patterns that could be spam
    if (/(!{3,})|(\?{3,})|buy\s+now|limited\s+time/gi.test(content)) {
      warnings.push('Message contains suspicious patterns');
    }

    // Check for excessive emoji (simplified check for common emoji patterns)
    const emojiCount = (content.match(/[😀😃😄😁🙂😊😇🥰😍😘😗🤔🤨😐😑😶🙄😬🤐😷🤢🤮🤧🥶🥵🥴😵🤯🤠🥳🥸😎🤓🧐😕😟🙁😮😯😲😳🥺😦😧😨😰😱🤤😴🥱😪😮‍💨]/g) || []).length;
    if (emojiCount > 10) {
      warnings.push('Message contains many emojis');
    }

    // Check for excessive special characters
    const specialCharCount = (content.match(/[^a-zA-Z0-9\s]/g) || []).length;
    const totalChars = content.length;
    if (specialCharCount / totalChars > 0.5) {
      warnings.push('Message contains many special characters');
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * Sanitize message content
   */
  private sanitizeContent(content: string): string {
    // Handle null/undefined content
    if (!content || typeof content !== 'string') {
      return '';
    }

    let sanitized = content;

    // Remove excessive whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim();

    // Remove control characters
    sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');

    // Normalize line breaks
    sanitized = sanitized.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // Remove excessive line breaks
    sanitized = sanitized.replace(/\n{3,}/g, '\n\n');

    // Trim each line
    sanitized = sanitized.split('\n').map(line => line.trim()).join('\n');

    return sanitized;
  }

  private rateLimitStore = new Map<string, { count: number; resetTime: number }>();

  /**
     * Check rate limiting
     */
  async checkRateLimit(
    userId: string,
    options: ValidationOptions
  ): Promise<{ allowed: boolean; remainingTime?: number }> {
    if (!options.rateLimit) {
      return { allowed: true };
    }

    const { maxMessages, timeWindow } = options.rateLimit;
    const now = Date.now();
    const key = userId;
    const record = this.rateLimitStore.get(key);

    if (!record || now > record.resetTime) {
      // First request or window expired
      this.rateLimitStore.set(key, { count: 1, resetTime: now + timeWindow });
      return { allowed: true };
    }

    if (record.count >= maxMessages) {
      return { allowed: false, remainingTime: record.resetTime - now };
    }

    record.count++;
    return { allowed: true };
  }

  /**
    * Enable or disable profanity filtering
    */
  setProfanityFilterEnabled(enabled: boolean): void {
    this.profanityFilterEnabled = enabled;
  }

  /**
    * Get current profanity filter status
    */
  isProfanityFilterEnabled(): boolean {
    return this.profanityFilterEnabled;
  }

  /**
    * Configure profanity filter from environment variable
    */
  configureFromEnvironment(): void {
    const envSetting = process.env.DISABLE_PROFANITY_FILTER;
    if (envSetting === 'true' || envSetting === '1') {
      this.profanityFilterEnabled = false;
    } else if (envSetting === 'false' || envSetting === '0') {
      this.profanityFilterEnabled = true;
    }
    // If not set, keep default (enabled)
  }
}