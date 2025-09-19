import { ChatMessage, Character, Conversation, AIProcessingRequest, AIProcessingResponse } from '../types';
import { MessageValidator, ValidationResult } from './MessageValidator';
import { MessageSanitizer, SanitizationResult } from './MessageSanitizer';
import { MessageRouter, RoutingDecision, RoutingContext } from './MessageRouter';
import { AIService } from './AIService';
import { ConversationContextBuilder } from './ConversationContextBuilder';
import { getConfig } from '../config/index';

export interface ProcessingOptions {
  validate?: boolean;
  sanitize?: boolean;
  route?: boolean;
  includeMetadata?: boolean;
  fallbackOnError?: boolean;
  maxRetries?: number;
  profanityFilterEnabled?: boolean; // Pass through to validator
}

export interface ProcessingResult {
  success: boolean;
  message: ChatMessage;
  validation?: ValidationResult;
  sanitization?: SanitizationResult;
  routing?: RoutingDecision;
  aiResponse?: AIProcessingResponse;
  processingTime: number;
  errors: string[];
  warnings: string[];
}

export class MessageProcessor {
  private validator: MessageValidator;
  private sanitizer: MessageSanitizer;
  private router: MessageRouter;
  private aiService: AIService;
  private contextBuilder: ConversationContextBuilder;

  constructor(
    validator?: MessageValidator,
    sanitizer?: MessageSanitizer,
    router?: MessageRouter,
    aiService?: AIService,
    contextBuilder?: ConversationContextBuilder
  ) {
    const config = getConfig();
    this.validator = validator || new MessageValidator(config.messageProcessing.profanityFilterEnabled);
    this.sanitizer = sanitizer || new MessageSanitizer();
    this.router = router || new MessageRouter();
    this.aiService = aiService || new AIService();
    this.contextBuilder = contextBuilder || new ConversationContextBuilder();
  }

  /**
   * Process a message through the complete pipeline
   */
  async processMessage(
    message: ChatMessage,
    character: Character,
    conversation: Conversation,
    messageHistory: ChatMessage[],
    options: ProcessingOptions = {}
  ): Promise<ProcessingResult> {
    const startTime = performance.now();
    const errors: string[] = [];
    const warnings: string[] = [];

    let processedMessage = { ...message };
    let validation: ValidationResult | undefined;
    let sanitization: SanitizationResult | undefined;
    let routing: RoutingDecision | undefined;
    let aiResponse: AIProcessingResponse | undefined;

    try {
      // Step 1: Validation
      if (options.validate !== false) {
        const validationOptions = options.profanityFilterEnabled !== undefined
          ? { profanityFilterEnabled: options.profanityFilterEnabled }
          : {};
        validation = await this.validator.validateMessage(processedMessage, validationOptions);
        if (!validation.isValid) {
          if (!options.fallbackOnError) {
            errors.push(...validation.errors);
            return this.createErrorResult(processedMessage, errors, warnings, startTime, validation);
          } else {
            // With fallback enabled, classify errors as critical or recoverable
            const { critical, recoverable } = this.classifyValidationErrors(validation.errors);
            
            // Critical errors cannot be recovered even with fallback
            if (critical.length > 0) {
              errors.push(...critical);
              return this.createErrorResult(processedMessage, errors, warnings, startTime, validation);
            }
            
            // Recoverable errors become warnings with fallback
            warnings.push(...recoverable.map(error => `Validation warning (fallback): ${error}`));
          }
        }
        warnings.push(...validation.warnings);

        // Use sanitized content if available
        if (validation.sanitizedMessage) {
          processedMessage.content = validation.sanitizedMessage;
        }
      }

      // Step 2: Sanitization
      if (options.sanitize !== false) {
        sanitization = this.sanitizer.sanitizeMessage(processedMessage);
        processedMessage.content = sanitization.sanitizedContent;
        warnings.push(...sanitization.warnings);
      }

      // Step 3: Routing Decision
      if (options.route !== false) {
        const routingContext: RoutingContext = {
          character,
          conversation,
          messageHistory,
          userPreferences: {
            preferredService: 'ollama', // Could be from user settings
            responseSpeed: 'balanced'
          },
          systemLoad: {
            ollamaAvailable: true, // Could check actual service status
            openaiQuotaRemaining: 1000,
            anthropicQuotaRemaining: 1000
          }
        };

        routing = await this.router.routeMessage(processedMessage, routingContext);
      }

      // Step 4: AI Processing (only if routing is enabled)
      // If route is explicitly false, skip AI processing entirely
      // If route is true or undefined (default), do AI processing
      if (options.route !== false) {
        try {
          aiResponse = await this.processWithAI(processedMessage, character, conversation, messageHistory, routing, options);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'AI processing error';
          if (!options.fallbackOnError) {
            errors.push(`AI processing failed: ${errorMessage}`);
            return this.createErrorResult(processedMessage, errors, warnings, startTime, validation, sanitization, routing);
          } else {
            warnings.push(`AI processing failed: ${errorMessage}`);
          }
        }
      }

      // Step 5: Post-processing (only apply metadata, don't change message content)
      if (aiResponse && options.includeMetadata) {
        processedMessage = await this.postProcessMessage(processedMessage, aiResponse, options);
      }

      // Determine success based on whether there were any errors
      const hasErrors = errors.length > 0;
      
      return {
        success: !hasErrors,
        message: processedMessage,
        validation,
        sanitization,
        routing,
        aiResponse,
        processingTime: Math.max(1, Math.round(performance.now() - startTime)),
        errors,
        warnings
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown processing error';
      errors.push(`Processing failed: ${errorMessage}`);

      return this.createErrorResult(processedMessage, errors, warnings, startTime, validation, sanitization, routing);
    }
  }

  /**
   * Process message with AI service
   */
  private async processWithAI(
    message: ChatMessage,
    character: Character,
    conversation: Conversation,
    messageHistory: ChatMessage[],
    routing?: RoutingDecision,
    options?: ProcessingOptions
  ): Promise<AIProcessingResponse | undefined> {
    let maxRetries = options?.maxRetries || 2;
    let lastError: Error | null = null;

    // Try primary service first
    if (routing?.service) {
      try {
        return await this.callAIService(routing.service, message, character, conversation, messageHistory);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('AI service error');
      }
    }

    // Try fallback services
    if (routing?.fallbackServices && routing.fallbackServices.length > 0) {
      for (const fallbackService of routing.fallbackServices) {
        if (maxRetries > 0) {
          try {
            return await this.callAIService(fallbackService as any, message, character, conversation, messageHistory);
          } catch (error) {
            lastError = error instanceof Error ? error : new Error('Fallback AI service error');
            maxRetries--;
          }
        }
      }
    }

    // Final fallback - use default service
    try {
      return await this.callAIService('ollama', message, character, conversation, messageHistory);
    } catch (error) {
      if (lastError) throw lastError;
      throw error;
    }
  }

  /**
   * Call specific AI service
   */
  private async callAIService(
    service: 'ollama' | 'openai' | 'anthropic' | 'fallback',
    message: ChatMessage,
    character: Character,
    conversation: Conversation,
    messageHistory: ChatMessage[]
  ): Promise<AIProcessingResponse> {
    // Build context for AI processing
    const context = await this.contextBuilder.buildContext(character, messageHistory, message.content);

    const aiRequest: AIProcessingRequest = {
      message,
      context,
      character,
      conversation,
      instructions: {
        personality: `You are ${character.name}. ${JSON.stringify(character.personality)}`,
        behavior: 'Respond naturally and stay in character.',
        constraints: ['Stay in character', 'Be helpful and engaging'],
        goals: ['Provide meaningful interaction', 'Maintain conversation flow'],
        memoryIntegration: true,
        emotionalAwareness: true
      }
    };

    // Route to appropriate service
    switch (service) {
      case 'ollama':
        return await this.processWithOllama(aiRequest);
      case 'openai':
        return await this.processWithOpenAI(aiRequest);
      case 'anthropic':
        return await this.processWithAnthropic(aiRequest);
      case 'fallback':
        return await this.processWithFallback(aiRequest);
      default:
        throw new Error(`Unsupported AI service: ${service}`);
    }
  }

  /**
   * Process with Ollama
   */
  private async processWithOllama(request: AIProcessingRequest): Promise<AIProcessingResponse> {
    const response = await this.aiService.generateCharacterResponse({
      character: request.character,
      message: request.message.content,
      context: request.context,
      conversationHistory: [] // Would be populated from context
    });

    return {
      content: response.content,
      messageType: 'text',
      emotionalState: {
        primaryMood: 'neutral',
        intensity: 0.5,
        secondaryEmotions: [],
        triggers: [],
        stability: 0.8,
        valence: 0.2,
        arousal: 0.4
      },
      decisionFactors: [],
      memoryReferences: [],
      confidence: response.metadata.confidence,
      processingMetadata: {
        model: response.metadata.modelUsed,
        tokensUsed: response.metadata.tokensUsed,
        processingTime: response.metadata.processingTime,
        temperature: 0.8,
        stopReason: 'stop'
      }
    };
  }

  /**
   * Process with OpenAI (placeholder)
   */
  private async processWithOpenAI(request: AIProcessingRequest): Promise<AIProcessingResponse> {
    // Placeholder - would integrate with OpenAI API
    throw new Error('OpenAI integration not implemented');
  }

  /**
   * Process with Anthropic (placeholder)
   */
  private async processWithAnthropic(request: AIProcessingRequest): Promise<AIProcessingResponse> {
    // Placeholder - would integrate with Anthropic API
    throw new Error('Anthropic integration not implemented');
  }

  /**
   * Process with fallback (simple response generation)
   */
  private async processWithFallback(request: AIProcessingRequest): Promise<AIProcessingResponse> {
    const fallbackResponses = [
      "I understand what you're saying.",
      "That's an interesting point.",
      "Tell me more about that.",
      "I appreciate you sharing that with me.",
      "How do you feel about that?"
    ];

    const response = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];

    return {
      content: response,
      messageType: 'text',
      emotionalState: {
        primaryMood: 'neutral',
        intensity: 0.3,
        secondaryEmotions: ['engaged'],
        triggers: [],
        stability: 0.9,
        valence: 0.1,
        arousal: 0.2
      },
      decisionFactors: [{
        type: 'personality',
        factor: 'fallback',
        weight: 0.5,
        description: 'Using fallback response generation'
      }],
      memoryReferences: [],
      confidence: 0.5,
      processingMetadata: {
        model: 'fallback',
        tokensUsed: response.split(' ').length,
        processingTime: 100,
        temperature: 0.5,
        stopReason: 'fallback'
      }
    };
  }

  /**
   * Post-process the message after AI response (only add metadata, preserve original content)
   */
  private async postProcessMessage(
    message: ChatMessage,
    aiResponse: AIProcessingResponse,
    options: ProcessingOptions
  ): Promise<ChatMessage> {
    const processedMessage = { ...message };

    // Add metadata if requested (but don't change the message content)
    if (options.includeMetadata) {
      processedMessage.metadata = {
        processingTime: aiResponse.processingMetadata.processingTime,
        confidence: aiResponse.confidence,
        tokensUsed: aiResponse.processingMetadata.tokensUsed,
        modelUsed: aiResponse.processingMetadata.model,
        personalityInfluence: {},
        memoryInfluence: aiResponse.memoryReferences,
        emotionalTriggers: aiResponse.emotionalState.triggers,
        decisionFactors: aiResponse.decisionFactors
      };
    }

    // DO NOT modify message content - preserve the user's original message
    // The AI response content should be handled separately by the calling code

    return processedMessage;
  }

  /**
   * Create error result
   */
  private createErrorResult(
    message: ChatMessage,
    errors: string[],
    warnings: string[],
    startTime: number,
    validation?: ValidationResult,
    sanitization?: SanitizationResult,
    routing?: RoutingDecision
  ): ProcessingResult {
    return {
      success: false,
      message,
      validation,
      sanitization,
      routing,
      processingTime: Math.max(1, Math.round(performance.now() - startTime)),
      errors,
      warnings
    };
  }

  /**
   * Get processing statistics
   */
  getProcessingStats(): {
    totalProcessed: number;
    averageProcessingTime: number;
    successRate: number;
    commonErrors: string[];
    serviceUsage: Record<string, number>;
  } {
    // Placeholder - would track actual statistics
    return {
      totalProcessed: 0,
      averageProcessingTime: 0,
      successRate: 0,
      commonErrors: [],
      serviceUsage: {
        ollama: 0,
        openai: 0,
        anthropic: 0,
        fallback: 0
      }
    };
  }

  /**
   * Health check for the processing pipeline
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: Record<string, boolean>;
    errors: string[];
  }> {
    const services: Record<string, boolean> = {};
    const errors: string[] = [];

    // Check AI service
    try {
      services.ai = await this.aiService.testConnection();
    } catch (error) {
      services.ai = false;
      errors.push('AI service unavailable');
    }

    // Determine overall status
    const healthyServices = Object.values(services).filter(Boolean).length;
    const totalServices = Object.keys(services).length;

    let status: 'healthy' | 'degraded' | 'unhealthy';
    if (healthyServices === totalServices) {
      status = 'healthy';
    } else if (healthyServices > 0) {
      status = 'degraded';
    } else {
      status = 'unhealthy';
    }

     return {
       status,
       services,
       errors
     };
   }

   /**
    * Helper method to classify validation errors as critical or recoverable
    * Critical errors cannot be handled with fallback (structural issues)
    * Recoverable errors can be handled with fallback (content issues)
    */
   private classifyValidationErrors(errors: string[]): {
     critical: string[];
     recoverable: string[];
   } {
     const critical: string[] = [];
     const recoverable: string[] = [];

     for (const error of errors) {
       // Critical errors that cannot be recovered with fallback
       if (
         error.includes('content is required') ||
         error.includes('sender is required') ||
         error.includes('ID is required') ||
         error.includes('Invalid message sender type') ||
         error.includes('Invalid message type')
       ) {
         critical.push(error);
       } else {
         // Content-based errors that can be handled with fallback
         recoverable.push(error);
       }
     }

     return { critical, recoverable };
   }
 }

/**
 * Factory function to create message processor
 */
export function createMessageProcessor(
  validator?: MessageValidator,
  sanitizer?: MessageSanitizer,
  router?: MessageRouter,
  aiService?: AIService,
  contextBuilder?: ConversationContextBuilder
): MessageProcessor {
  return new MessageProcessor(validator, sanitizer, router, aiService, contextBuilder);
}