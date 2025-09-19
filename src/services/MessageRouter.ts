import { ChatMessage, Character, Conversation } from '../types';

export interface RoutingDecision {
  service: 'ollama' | 'openai' | 'anthropic' | 'fallback';
  model?: string;
  priority: number; // 0-1, higher = more suitable
  reasoning: string[];
  fallbackServices: string[];
}

export interface RoutingContext {
  character: Character;
  conversation: Conversation;
  messageHistory: ChatMessage[];
  userPreferences?: {
    preferredService?: string;
    maxTokens?: number;
    responseSpeed?: 'fast' | 'balanced' | 'quality';
  };
  systemLoad?: {
    ollamaAvailable: boolean;
    openaiQuotaRemaining: number;
    anthropicQuotaRemaining: number;
  };
}

export class MessageRouter {
  private readonly DEFAULT_MODEL_OLLAMA = 'qwen3:8b';
  private readonly DEFAULT_MODEL_OPENAI = 'gpt-4';
  private readonly DEFAULT_MODEL_ANTHROPIC = 'claude-3-sonnet';

  /**
   * Determine the best AI service for processing a message
   */
  async routeMessage(
    message: ChatMessage,
    context: RoutingContext
  ): Promise<RoutingDecision> {
    const decisions: RoutingDecision[] = [];

    // Evaluate each service
    decisions.push(await this.evaluateOllama(message, context));
    decisions.push(await this.evaluateOpenAI(message, context));
    decisions.push(await this.evaluateAnthropic(message, context));

     // Sort by priority and return the best
     decisions.sort((a, b) => b.priority - a.priority);

     const bestDecision = decisions[0];

     // Ensure fallback services are available - take the next best service plus fallback
     const nextBestServices = decisions
       .slice(1)
       .filter(d => d.priority > 0.1)
       .map(d => d.service)
       .slice(0, 1); // Only take the top alternative

     bestDecision.fallbackServices = [...nextBestServices, 'fallback'];

     return bestDecision;
  }

  /**
   * Evaluate Ollama service suitability
   */
  private async evaluateOllama(
    message: ChatMessage,
    context: RoutingContext
  ): Promise<RoutingDecision> {
    let priority = 0.5; // Base priority
    const reasoning: string[] = [];

     // Check system availability (assume available if not specified)
     if (context.systemLoad && !context.systemLoad.ollamaAvailable) {
      return {
        service: 'ollama',
        priority: 0,
        reasoning: ['Ollama service is not available'],
        fallbackServices: []
      };
    }

     // Personality-driven content (Ollama excels at creative, personality-driven responses)
     if (this.isPersonalityDriven(message, context.character)) {
       priority += 0.3;
       reasoning.push('Message requires personality-driven response');
     }

     // Extra bonus for highly creative characters
     if (context.character.personality?.traits?.creativity && context.character.personality.traits.creativity > 0.75) {
       priority += 0.2;
       reasoning.push('Character is highly creative');  
     }

     // Creative or narrative content
     if (this.isCreativeContent(message.content)) {
       priority += 0.2;
       reasoning.push('Creative content detected');
     }

     // Memory-intensive conversations
     if (this.isMemoryIntensive(context.messageHistory)) {
       priority += 0.2;
       reasoning.push('Conversation has memory context');
     }

     // Consider conversation history context for technical discussions
     if (context.messageHistory.length > 0) {
       const recentTechnical = context.messageHistory.slice(-3).some(msg => 
         this.isTechnicalContent(msg.content)
       );
       if (recentTechnical) {
         priority += 0.1;
         reasoning.push('Technical conversation history context');
       }
     }

     // Consider conversation history context
     if (context.messageHistory.length > 0) {
       const recentTechnical = context.messageHistory.slice(-3).some(msg => 
         this.isTechnicalContent(msg.content)
       );
       if (recentTechnical) {
         priority += 0.1;
         reasoning.push('Technical conversation history context');
       }
     }

    // User preference
    if (context.userPreferences?.preferredService === 'ollama') {
      priority += 0.4;
      reasoning.push('User prefers Ollama service');
    }

    // Speed preference
    if (context.userPreferences?.responseSpeed === 'fast') {
      priority += 0.1;
      reasoning.push('Fast response preferred');
    }

    // Cost consideration (Ollama is free)
    priority += 0.1;
    reasoning.push('Cost-effective option');

    return {
      service: 'ollama',
      model: this.DEFAULT_MODEL_OLLAMA,
      priority: Math.min(priority, 1.0),
      reasoning,
      fallbackServices: []
    };
  }

  /**
   * Evaluate OpenAI service suitability
   */
  private async evaluateOpenAI(
    message: ChatMessage,
    context: RoutingContext
  ): Promise<RoutingDecision> {
    let priority = 0.4; // Base priority
    const reasoning: string[] = [];

     // Check quota availability (assume available if not specified)
     if (context.systemLoad && context.systemLoad.openaiQuotaRemaining <= 0) {
      return {
        service: 'openai',
        priority: 0,
        reasoning: ['OpenAI quota exceeded'],
        fallbackServices: []
      };
    }

    // Complex reasoning tasks
    if (this.isComplexReasoning(message.content)) {
      priority += 0.3;
      reasoning.push('Complex reasoning required');
    }

     // Technical or analytical content
     if (this.isTechnicalContent(message.content)) {
       priority += 0.2;
       reasoning.push('Technical content detected');
     }

     // Consider conversation history context
     if (context.messageHistory.length > 0) {
       const recentTechnical = context.messageHistory.slice(-3).some(msg => 
         this.isTechnicalContent(msg.content)
       );
       if (recentTechnical) {
         priority += 0.1;
         reasoning.push('Technical conversation history context');
       }
     }

    // Long-form responses needed
    if (this.requiresLongResponse(message, context)) {
      priority += 0.2;
      reasoning.push('Long-form response needed');
    }

    // User preference
    if (context.userPreferences?.preferredService === 'openai') {
      priority += 0.4;
      reasoning.push('User prefers OpenAI service');
    }

    // Quality preference
    if (context.userPreferences?.responseSpeed === 'quality') {
      priority += 0.2;
      reasoning.push('High quality response preferred');
    }

    // Token limit consideration
    if (context.userPreferences?.maxTokens && context.userPreferences.maxTokens > 4000) {
      priority += 0.1;
      reasoning.push('High token limit supported');
    }

    return {
      service: 'openai',
      model: this.DEFAULT_MODEL_OPENAI,
      priority: Math.min(priority, 1.0),
      reasoning,
      fallbackServices: []
    };
  }

  /**
   * Evaluate Anthropic service suitability
   */
  private async evaluateAnthropic(
    message: ChatMessage,
    context: RoutingContext
  ): Promise<RoutingDecision> {
    let priority = 0.3; // Base priority
    const reasoning: string[] = [];

     // Check quota availability (assume available if not specified)
     if (context.systemLoad && context.systemLoad.anthropicQuotaRemaining <= 0) {
      return {
        service: 'anthropic',
        priority: 0,
        reasoning: ['Anthropic quota exceeded'],
        fallbackServices: []
      };
    }

    // Ethical or safety-critical content
    if (this.isSafetyCritical(message.content)) {
      priority += 0.4;
      reasoning.push('Safety-critical content detected');
    }

    // Nuanced emotional content
    if (this.isEmotionalContent(message.content)) {
      priority += 0.3;
      reasoning.push('Emotional nuance required');
    }

    // Philosophical or ethical discussions
    if (this.isPhilosophicalContent(message.content)) {
      priority += 0.2;
      reasoning.push('Philosophical content detected');
    }

    // User preference
    if (context.userPreferences?.preferredService === 'anthropic') {
      priority += 0.4;
      reasoning.push('User prefers Anthropic service');
    }

     // Balanced quality/speed
     if (context.userPreferences?.responseSpeed === 'balanced') {
       priority += 0.2;
       reasoning.push('Balanced quality/speed preferred');
     }

     // Quality preference (Anthropic is good for thoughtful, high-quality responses)
     if (context.userPreferences?.responseSpeed === 'quality') {
       priority += 0.3;
       reasoning.push('High quality response preferred');
     }

    return {
      service: 'anthropic',
      model: this.DEFAULT_MODEL_ANTHROPIC,
      priority: Math.min(priority, 1.0),
      reasoning,
      fallbackServices: []
    };
  }

   /**
    * Check if message requires personality-driven response
    */
   private isPersonalityDriven(message: ChatMessage, character: Character): boolean {
     const content = message.content.toLowerCase();

     // Check for personal questions
     const personalQuestions = [
       'what do you think', 'how do you feel', 'what would you do',
       'tell me about', 'what\'s your', 'do you like', 'are you',
       'how are you'
     ];

     if (personalQuestions.some(q => content.includes(q))) {
       return true;
     }

     // Check for character-specific references
     if (content.includes(character.name.toLowerCase())) {
       return true;
     }

     // Check for personality trait triggers
     const personalityKeywords = [
       'personality', 'character', 'person', 'you', 'your'
     ];

     if (personalityKeywords.some(keyword => content.includes(keyword))) {
       return true;
     }

     // Consider character traits - creative/open characters are more personality-driven
     if (character.personality?.traits) {
       const creativity = character.personality.traits.creativity || 0;
       const openness = character.personality.traits.openness || 0;
       // If character is highly creative (>0.8) or open (>0.85), consider personality-driven
       if (creativity > 0.8 || openness > 0.85) {
         return true;
       }
     }

     return false;
   }

  /**
   * Check if content is creative or narrative
   */
  private isCreativeContent(content: string): boolean {
    const creativeIndicators = [
      'imagine', 'create', 'story', 'write', 'describe',
      'picture', 'scene', 'narrative', 'creative'
    ];

    return creativeIndicators.some(indicator =>
      content.toLowerCase().includes(indicator)
    );
  }

  /**
   * Check if conversation is memory-intensive
   */
  private isMemoryIntensive(messageHistory: ChatMessage[]): boolean {
    if (messageHistory.length < 5) return false;

    const recentMessages = messageHistory.slice(-10);
    const memoryReferences = recentMessages.filter(msg =>
      /\b(remember|recall|before|earlier|previously|last time)\b/i.test(msg.content)
    );

    return memoryReferences.length > 2;
  }

  /**
   * Check if content requires complex reasoning
   */
  private isComplexReasoning(content: string): boolean {
    const reasoningIndicators = [
      'analyze', 'explain', 'why', 'because', 'therefore',
      'however', 'moreover', 'consequently', 'compare'
    ];

    return reasoningIndicators.some(indicator =>
      content.toLowerCase().includes(indicator)
    );
  }

  /**
   * Check if content is technical
   */
   private isTechnicalContent(content: string): boolean {
     const technicalIndicators = [
       'code', 'programming', 'algorithm', 'function', 'variable',
       'database', 'api', 'server', 'client', 'framework', 'technical'
     ];

    return technicalIndicators.some(indicator =>
      content.toLowerCase().includes(indicator)
    );
  }

  /**
   * Check if response needs to be long-form
   */
  private requiresLongResponse(message: ChatMessage, context: RoutingContext): boolean {
    // Check message length
    if (message.content.length > 100) return true;

    // Check conversation context
    if (!context.messageHistory || context.messageHistory.length === 0) return false;
    
    const recentMessages = context.messageHistory.slice(-5);
    const avgMessageLength = recentMessages.reduce((sum, msg) => sum + msg.content.length, 0) / recentMessages.length;

    return avgMessageLength > 80;
  }

  /**
   * Check if content is safety-critical
   */
  private isSafetyCritical(content: string): boolean {
    const safetyKeywords = [
      'harm', 'danger', 'risk', 'safe', 'unsafe', 'warning',
      'caution', 'emergency', 'help', 'crisis'
    ];

    return safetyKeywords.some(keyword =>
      content.toLowerCase().includes(keyword)
    );
  }

  /**
   * Check if content is emotional
   */
  private isEmotionalContent(content: string): boolean {
    const emotionalIndicators = [
      'feel', 'emotion', 'mood', 'happy', 'sad', 'angry',
      'worried', 'excited', 'anxious', 'confused'
    ];

    return emotionalIndicators.some(indicator =>
      content.toLowerCase().includes(indicator)
    );
  }

  /**
   * Check if content is philosophical
   */
  private isPhilosophicalContent(content: string): boolean {
    const philosophicalIndicators = [
      'meaning', 'purpose', 'existence', 'reality', 'truth',
      'morality', 'ethics', 'philosophy', 'life', 'universe'
    ];

    return philosophicalIndicators.some(indicator =>
      content.toLowerCase().includes(indicator)
    );
  }

  /**
   * Get routing statistics for monitoring
   */
  getRoutingStats(): {
    serviceUsage: Record<string, number>;
    averagePriority: Record<string, number>;
    commonReasoning: string[];
  } {
    // This would track routing decisions over time
    // For now, return placeholder data
    return {
      serviceUsage: {
        ollama: 0.6,
        openai: 0.3,
        anthropic: 0.1
      },
      averagePriority: {
        ollama: 0.7,
        openai: 0.6,
        anthropic: 0.5
      },
      commonReasoning: [
        'Personality-driven response',
        'Creative content',
        'Complex reasoning',
        'Technical content'
      ]
    };
  }
}