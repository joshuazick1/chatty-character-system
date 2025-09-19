import {
  Character,
  ChatMessage,
  ChatContext,
  EmotionalState,
  ConversationState,
  ContextWindow,
  FuzzyMemory,
  Memory,
  Personality,
  MessageMetadata,
  DecisionFactor
} from '../types';

/**
 * Advanced conversation context builder for maintaining personality consistency
 * and managing conversation flow across multiple interactions
 */
export class ConversationContextBuilder {
  private readonly MAX_CONTEXT_TOKENS = 4000;
  private readonly MAX_RECENT_MESSAGES = 20;
  private readonly MAX_MEMORY_REFERENCES = 5;
  private readonly CONTEXT_FADE_FACTOR = 0.8; // How much older context is weighted

  /**
   * Build comprehensive conversation context for AI processing
   */
  async buildContext(
    character: Character,
    conversationHistory: ChatMessage[],
    currentMessage: string,
    fuzzyMemories?: FuzzyMemory[]
  ): Promise<ChatContext> {
    const recentMessages = this.getRecentMessages(conversationHistory);
    const contextWindow = this.buildContextWindow(recentMessages);
    const emotionalState = this.calculateEmotionalState(recentMessages, character);
    const conversationState = this.calculateConversationState(recentMessages, character);
    const personalityContext = this.extractPersonalityContext(character, recentMessages);

    return {
      personality: personalityContext,
      emotionalState,
      recentMemories: this.getRelevantMemories(character.memories, recentMessages),
      currentSituation: this.determineCurrentSituation(recentMessages, currentMessage),
      conversationState,
      fuzzyMemories: fuzzyMemories || [],
      contextWindow
    };
  }

  /**
   * Build optimized context window for AI processing
   */
  private buildContextWindow(messages: ChatMessage[]): ContextWindow {
    const contextMessages = this.optimizeContextMessages(messages);
    const currentTokens = this.estimateTokens(contextMessages);
    const keyPoints = this.extractKeyConversationPoints(contextMessages);

    return {
      messages: contextMessages,
      maxTokens: this.MAX_CONTEXT_TOKENS,
      currentTokens,
      summary: this.generateContextSummary(contextMessages),
      keyPoints
    };
  }

  /**
   * Optimize messages for context window to stay within token limits
   */
  private optimizeContextMessages(messages: ChatMessage[]): ChatMessage[] {
    if (messages.length <= this.MAX_RECENT_MESSAGES) {
      return messages;
    }

    // Keep most recent messages
    const recentMessages = messages.slice(-this.MAX_RECENT_MESSAGES);

    // If still over token limit, summarize older messages
    const totalTokens = this.estimateTokens(recentMessages);
    if (totalTokens > this.MAX_CONTEXT_TOKENS) {
      return this.compressContextMessages(recentMessages);
    }

    return recentMessages;
  }

  /**
   * Compress context messages when over token limit
   */
  private compressContextMessages(messages: ChatMessage[]): ChatMessage[] {
    const compressed: ChatMessage[] = [];
    let currentTokens = 0;

    // Always include the most recent message
    const mostRecent = messages[messages.length - 1];
    compressed.push(mostRecent);
    currentTokens += this.estimateMessageTokens(mostRecent);

    // Add other messages in reverse chronological order until token limit
    for (let i = messages.length - 2; i >= 0; i--) {
      const message = messages[i];
      const messageTokens = this.estimateMessageTokens(message);

      if (currentTokens + messageTokens <= this.MAX_CONTEXT_TOKENS) {
        compressed.unshift(message);
        currentTokens += messageTokens;
      } else {
        // Create a summary message for remaining context
        const summaryMessage = this.createSummaryMessage(messages.slice(0, i + 1));
        if (summaryMessage) {
          compressed.unshift(summaryMessage);
        }
        break;
      }
    }

    return compressed;
  }

  /**
   * Create a summary message for compressed context
   */
  private createSummaryMessage(olderMessages: ChatMessage[]): ChatMessage | null {
    if (olderMessages.length === 0) return null;

    const summary = this.generateContextSummary(olderMessages);
    if (!summary) return null;

    return {
      id: `summary-${Date.now()}`,
      conversationId: olderMessages[0].conversationId,
      characterId: olderMessages[0].characterId,
      userId: olderMessages[0].userId,
      content: `[Context Summary: ${summary}]`,
      sender: 'system',
      messageType: 'system',
      timestamp: olderMessages[0].timestamp,
      context: {} as ChatContext, // Will be filled by caller
      metadata: this.createSummaryMetadata(olderMessages)
    };
  }

  /**
   * Generate a concise summary of conversation context
   */
  private generateContextSummary(messages: ChatMessage[]): string {
    if (messages.length === 0) return '';

    const topics = this.extractTopics(messages);
    const emotionalTone = this.determineEmotionalTone(messages);
    const keyEvents = this.extractKeyEvents(messages);

    let summary = '';

    if (topics.length > 0) {
      summary += `Topics discussed: ${topics.slice(0, 3).join(', ')}. `;
    }

    if (emotionalTone) {
      summary += `Overall tone: ${emotionalTone}. `;
    }

    if (keyEvents.length > 0) {
      summary += `Key points: ${keyEvents.slice(0, 2).join('; ')}.`;
    }

    return summary;
  }

  /**
   * Extract key conversation points for context
   */
  private extractKeyConversationPoints(messages: ChatMessage[]): string[] {
    const keyPoints: string[] = [];

    // Look for messages that indicate important conversation points
    messages.forEach(message => {
      if (message.content.length > 50) {
        // Check for question patterns
        if (message.content.includes('?') || message.content.match(/\b(what|how|why|when|where|who)\b/i)) {
          keyPoints.push(`Question: ${message.content.substring(0, 100)}...`);
        }

        // Check for emotional expressions
        if (this.containsEmotionalLanguage(message.content)) {
          keyPoints.push(`Emotional: ${message.content.substring(0, 100)}...`);
        }

        // Check for decision points
        if (message.content.match(/\b(decide|choice|plan|should|will)\b/i)) {
          keyPoints.push(`Decision: ${message.content.substring(0, 100)}...`);
        }
      }
    });

    return keyPoints.slice(0, 5); // Limit to 5 key points
  }

  /**
   * Calculate current emotional state from conversation
   */
  private calculateEmotionalState(messages: ChatMessage[], character: Character): EmotionalState {
    const recentMessages = messages.slice(-5); // Last 5 messages for emotional analysis

    let valence = 0;
    let arousal = 0.5;
    const emotions: Record<string, number> = {};
    const triggers: string[] = [];

    recentMessages.forEach(message => {
      const analysis = this.analyzeMessageEmotion(message.content);
      valence += analysis.valence;
      arousal = Math.max(arousal, analysis.arousal);

      // Track emotion frequencies
      analysis.emotions.forEach(emotion => {
        emotions[emotion] = (emotions[emotion] || 0) + 1;
      });

      // Collect emotional triggers
      triggers.push(...analysis.triggers);
    });

    // Average valence across messages
    valence = valence / recentMessages.length;

    // Determine primary mood
    const primaryMood = this.determinePrimaryMood(emotions, valence);

    // Determine secondary emotions (top 2 most frequent)
    const secondaryEmotions = Object.entries(emotions)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 2)
      .map(([emotion]) => emotion);

    // Calculate stability based on emotional consistency
    const stability = this.calculateEmotionalStability(recentMessages);

    return {
      primaryMood,
      intensity: Math.abs(valence),
      secondaryEmotions,
      triggers: Array.from(new Set(triggers)), // Remove duplicates
      stability,
      valence,
      arousal
    };
  }

  /**
   * Analyze emotion in a single message
   */
  private analyzeMessageEmotion(content: string): {
    valence: number;
    arousal: number;
    emotions: string[];
    triggers: string[];
  } {
    const lowerContent = content.toLowerCase();

    let valence = 0;
    let arousal = 0.3;
    const emotions: string[] = [];
    const triggers: string[] = [];

    // Positive emotions and valence
    const positiveWords = ['happy', 'excited', 'great', 'wonderful', 'amazing', 'love', 'like', 'good', 'awesome'];
    const positiveMatches = positiveWords.filter(word => lowerContent.includes(word));
    if (positiveMatches.length > 0) {
      valence += positiveMatches.length * 0.2;
      emotions.push('joy', 'excitement');
      triggers.push(...positiveMatches);
    }

    // Negative emotions and valence
    const negativeWords = ['sad', 'angry', 'frustrated', 'worried', 'hate', 'dislike', 'bad', 'terrible', 'awful'];
    const negativeMatches = negativeWords.filter(word => lowerContent.includes(word));
    if (negativeMatches.length > 0) {
      valence -= negativeMatches.length * 0.2;
      emotions.push('sadness', 'anger', 'frustration');
      triggers.push(...negativeMatches);
    }

    // High arousal indicators
    const highArousalWords = ['excited', 'angry', 'surprised', 'shocked', 'amazed', 'thrilled'];
    if (highArousalWords.some(word => lowerContent.includes(word))) {
      arousal = 0.8;
    }

    // Question marks indicate curiosity/uncertainty
    if (content.includes('?')) {
      emotions.push('curious');
      arousal = 0.6;
    }

    // Exclamation marks indicate emphasis/emotion
    const exclamationCount = (content.match(/!/g) || []).length;
    if (exclamationCount > 0) {
      arousal += Math.min(exclamationCount * 0.1, 0.3);
    }

    return {
      valence: Math.max(-1, Math.min(1, valence)),
      arousal: Math.max(0, Math.min(1, arousal)),
      emotions: Array.from(new Set(emotions)),
      triggers: Array.from(new Set(triggers))
    };
  }

  /**
   * Determine primary mood from emotion analysis
   */
  private determinePrimaryMood(emotions: Record<string, number>, valence: number): string {
    if (valence > 0.3) return 'positive';
    if (valence < -0.3) return 'negative';
    if (Object.keys(emotions).length === 0) return 'neutral';

    // Return most frequent emotion
    const [primaryEmotion] = Object.entries(emotions)
      .sort(([,a], [,b]) => b - a)[0];

    return primaryEmotion || 'neutral';
  }

  /**
   * Calculate emotional stability across messages
   */
  private calculateEmotionalStability(messages: ChatMessage[]): number {
    if (messages.length < 2) return 1.0;

    const emotionalStates = messages.map(msg => this.analyzeMessageEmotion(msg.content));
    const valences = emotionalStates.map(state => state.valence);

    // Calculate variance in valence (lower variance = higher stability)
    const mean = valences.reduce((sum, v) => sum + v, 0) / valences.length;
    const variance = valences.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / valences.length;

    // Convert variance to stability score (0-1)
    return Math.max(0, 1 - variance);
  }

  /**
   * Calculate conversation state metrics
   */
  private calculateConversationState(messages: ChatMessage[], character: Character): ConversationState {
    const topic = this.determineCurrentTopic(messages);
    const depth = this.calculateConversationDepth(messages);
    const engagement = this.calculateEngagementLevel(messages);
    const dominantEmotion = this.determineDominantEmotion(messages);

    return {
      topic,
      depth,
      engagement,
      lastActivity: messages[messages.length - 1]?.timestamp || new Date(),
      turnCount: messages.length,
      dominantEmotion,
      relationshipContext: this.calculateRelationshipContext(messages, character)
    };
  }

  /**
   * Determine current conversation topic
   */
  private determineCurrentTopic(messages: ChatMessage[]): string {
    const recentMessages = messages.slice(-5);
    const topics = this.extractTopics(recentMessages);

    // Return most frequent topic or 'general'
    const topicCounts = topics.reduce((counts, topic) => {
      counts[topic] = (counts[topic] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);

    const sortedTopics = Object.entries(topicCounts)
      .sort(([,a], [,b]) => b - a);

    return sortedTopics.length > 0 ? sortedTopics[0][0] : 'general';
  }

  /**
   * Calculate conversation depth (0-10 scale)
   */
  private calculateConversationDepth(messages: ChatMessage[]): number {
    if (messages.length < 2) return 0;

    let depth = 0;

    // Factor 1: Message length (longer messages suggest deeper conversation)
    const avgLength = messages.reduce((sum, msg) => sum + msg.content.length, 0) / messages.length;
    depth += Math.min(avgLength / 100, 3);

    // Factor 2: Question-response patterns (indicate engagement)
    const questionCount = messages.filter(msg => msg.content.includes('?')).length;
    depth += Math.min(questionCount * 0.5, 2);

    // Factor 3: Emotional content (emotional discussions tend to be deeper)
    const emotionalMessages = messages.filter(msg => this.containsEmotionalLanguage(msg.content)).length;
    depth += Math.min(emotionalMessages * 0.3, 2);

    // Factor 4: Topic consistency (sticking to topics suggests depth)
    const topics = this.extractTopics(messages);
    const uniqueTopics = new Set(topics);
    const consistency = topics.length > 0 ? uniqueTopics.size / topics.length : 0;
    depth += (1 - consistency) * 3; // More consistent = deeper

    return Math.min(Math.round(depth), 10);
  }

  /**
   * Calculate user engagement level
   */
  private calculateEngagementLevel(messages: ChatMessage[]): number {
    if (messages.length === 0) return 0;

    let engagement = 0;

    // Factor 1: Message frequency (more messages = higher engagement)
    const timeSpan = messages.length > 1 ?
      (messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()) / (1000 * 60) : 1;
    const frequency = messages.length / Math.max(timeSpan, 1);
    engagement += Math.min(frequency * 10, 0.4);

    // Factor 2: Message length (longer messages = higher engagement)
    const avgLength = messages.reduce((sum, msg) => sum + msg.content.length, 0) / messages.length;
    engagement += Math.min(avgLength / 200, 0.3);

    // Factor 3: Question asking (questions indicate active engagement)
    const questionCount = messages.filter(msg => msg.content.includes('?')).length;
    engagement += Math.min(questionCount * 0.1, 0.3);

    return Math.min(engagement, 1.0);
  }

  /**
   * Determine dominant emotion in conversation
   */
  private determineDominantEmotion(messages: ChatMessage[]): string {
    const emotions: Record<string, number> = {};

    messages.forEach(message => {
      const analysis = this.analyzeMessageEmotion(message.content);
      analysis.emotions.forEach(emotion => {
        emotions[emotion] = (emotions[emotion] || 0) + 1;
      });
    });

    const sortedEmotions = Object.entries(emotions)
      .sort(([,a], [,b]) => b - a);

    return sortedEmotions.length > 0 ? sortedEmotions[0][0] : 'neutral';
  }

  /**
   * Calculate relationship context
   */
  private calculateRelationshipContext(messages: ChatMessage[], character: Character) {
    // This would be more sophisticated in a full implementation
    // For now, return basic relationship metrics
    return {
      trust: 0.7, // Would be calculated from message patterns
      familiarity: Math.min(messages.length / 50, 1.0),
      rapport: 0.6,
      tension: 0.2,
      recentInteractions: [] // Would contain recent relationship events
    };
  }

  /**
   * Extract personality-relevant context from recent messages
   */
  private extractPersonalityContext(character: Character, messages: ChatMessage[]): Partial<Personality> {
    const personality = character.personality;
    const recentContent = messages.map(m => m.content).join(' ').toLowerCase();

    // Analyze which personality traits are being expressed or triggered
    const activeTraits: Record<string, number> = {};

    Object.keys(personality.traits || {}).forEach(trait => {
      const traitWords = this.getTraitKeywords(trait);
      const matches = traitWords.filter(word => recentContent.includes(word)).length;
      if (matches > 0) {
        activeTraits[trait] = Math.min(matches * 0.2, 1.0);
      }
    });

    return {
      traits: activeTraits,
      values: personality.values,
      motivations: personality.motivations,
      fears: personality.fears,
      goals: personality.goals
    };
  }

  /**
   * Get relevant memories for current context
   */
  private getRelevantMemories(memories: Memory[], messages: ChatMessage[]): Memory[] {
    if (memories.length === 0) return [];

    const recentContent = messages.map(m => m.content).join(' ').toLowerCase();

    // Simple relevance scoring based on keyword matching
    const scoredMemories = memories.map(memory => {
      const content = memory.content.toLowerCase();
      let relevance = 0;

      // Check for direct keyword matches
      const words = recentContent.split(/\s+/);
      words.forEach(word => {
        if (word.length > 3 && content.includes(word)) {
          relevance += 0.1;
        }
      });

      // Boost relevance for recent memories
      const daysSince = (Date.now() - memory.timestamp.getTime()) / (1000 * 60 * 60 * 24);
      relevance += Math.max(0, 1 - daysSince / 30); // Boost recent memories

      // Boost relevance for emotionally significant memories
      relevance += Math.abs(memory.emotionalImpact) * 0.2;

      return { memory, relevance };
    });

    // Return top 5 most relevant memories
    return scoredMemories
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, this.MAX_MEMORY_REFERENCES)
      .map(item => item.memory);
  }

  /**
   * Determine current situation from conversation
   */
  private determineCurrentSituation(messages: ChatMessage[], currentMessage: string): string {
    const recentMessages = messages.slice(-3);
    const allContent = [...recentMessages.map(m => m.content), currentMessage].join(' ');

    // Simple situation detection based on keywords
    if (allContent.match(/\b(help|assist|support|problem|issue|trouble)\b/i)) {
      return 'seeking_help';
    }
    if (allContent.match(/\b(tell|story|experience|remember|recall)\b/i)) {
      return 'sharing_story';
    }
    if (allContent.match(/\b(question|ask|wonder|curious)\b/i)) {
      return 'asking_questions';
    }
    if (allContent.match(/\b(feeling|emotion|mood|happy|sad|angry)\b/i)) {
      return 'emotional_discussion';
    }
    if (allContent.match(/\b(plan|decide|should|will|future)\b/i)) {
      return 'making_plans';
    }

    return 'general_conversation';
  }

  // Helper methods

  private getRecentMessages(messages: ChatMessage[]): ChatMessage[] {
    return messages.slice(-this.MAX_RECENT_MESSAGES);
  }

  private estimateTokens(messages: ChatMessage[]): number {
    return messages.reduce((sum, msg) => sum + this.estimateMessageTokens(msg), 0);
  }

  private estimateMessageTokens(message: ChatMessage): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(message.content.length / 4);
  }

  private containsEmotionalLanguage(content: string): boolean {
    const emotionalWords = [
      'happy', 'sad', 'angry', 'excited', 'worried', 'frustrated',
      'amazing', 'terrible', 'love', 'hate', 'fear', 'joy'
    ];
    return emotionalWords.some(word => content.toLowerCase().includes(word));
  }

  private extractTopics(messages: ChatMessage[]): string[] {
    const topics: string[] = [];
    const content = messages.map(m => m.content).join(' ').toLowerCase();

    // Simple topic extraction based on common categories
    const topicPatterns = {
      'personal': /\b(i|me|my|myself|personally)\b/gi,
      'relationship': /\b(friend|family|love|relationship|partner)\b/gi,
      'work': /\b(job|work|career|office|boss|colleague)\b/gi,
      'hobby': /\b(game|music|book|movie|sport|hobby)\b/gi,
      'emotion': /\b(feeling|emotion|mood|happy|sad|angry)\b/gi,
      'future': /\b(plan|future|goal|dream|hope|wish)\b/gi
    };

    Object.entries(topicPatterns).forEach(([topic, pattern]) => {
      if (pattern.test(content)) {
        topics.push(topic);
      }
    });

    return topics;
  }

  private extractKeyEvents(messages: ChatMessage[]): string[] {
    const events: string[] = [];

    messages.forEach(message => {
      // Look for statements that indicate important events or decisions
      if (message.content.match(/\b(decided|happened|occurred|experienced|achieved)\b/i)) {
        events.push(message.content.substring(0, 100) + '...');
      }
    });

    return events.slice(0, 3);
  }

  private determineEmotionalTone(messages: ChatMessage[]): string {
    const analyses = messages.map(m => this.analyzeMessageEmotion(m.content));
    const avgValence = analyses.reduce((sum, a) => sum + a.valence, 0) / analyses.length;

    if (avgValence > 0.2) return 'positive';
    if (avgValence < -0.2) return 'negative';
    return 'neutral';
  }

  private getTraitKeywords(trait: string): string[] {
    const traitKeywords: Record<string, string[]> = {
      'openness': ['curious', 'creative', 'imaginative', 'open', 'adventurous'],
      'conscientiousness': ['responsible', 'organized', 'careful', 'disciplined', 'reliable'],
      'extraversion': ['outgoing', 'social', 'energetic', 'talkative', 'enthusiastic'],
      'agreeableness': ['kind', 'helpful', 'compassionate', 'friendly', 'cooperative'],
      'neuroticism': ['anxious', 'sensitive', 'emotional', 'worried', 'nervous']
    };

    return traitKeywords[trait.toLowerCase()] || [];
  }

  private createSummaryMetadata(messages: ChatMessage[]): MessageMetadata {
    return {
      processingTime: 0,
      confidence: 0.9,
      tokensUsed: this.estimateTokens(messages),
      modelUsed: 'context-summary',
      personalityInfluence: {},
      memoryInfluence: [],
      emotionalTriggers: [],
      decisionFactors: []
    };
  }
}

/**
 * Factory function to create conversation context builder
 */
export function createConversationContextBuilder(): ConversationContextBuilder {
  return new ConversationContextBuilder();
}