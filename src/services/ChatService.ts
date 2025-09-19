import {
  ChatMessage,
  Conversation,
  ChatContext,
  EmotionalState,
  ConversationState,
  RelationshipContext,
  ContextWindow,
  MessageMetadata,
  DecisionFactor,
  AIProcessingRequest,
  AIProcessingResponse,
  ConversationAnalysis,
  Character,
  LifeEvent
} from '../types';
import { DatabaseService, DatabaseFactory } from '../storage/DatabaseInterface';
import { MemoryRetrievalService } from './MemoryRetrievalService';
import { MessageProcessor, ProcessingOptions } from './MessageProcessor';
import { LifeSimulationService } from './LifeSimulationService';

/**
 * Comprehensive chat service for managing conversations, messages, and AI interactions
 */
export class ChatService {
  private dbService: DatabaseService;
  private memoryService: MemoryRetrievalService;
  private messageProcessor: MessageProcessor;
  private lifeSimulationService: LifeSimulationService;

  constructor(
    dbService?: DatabaseService,
    memoryService?: MemoryRetrievalService,
    messageProcessor?: MessageProcessor,
    lifeSimulationService?: LifeSimulationService
  ) {
    // Initialize with in-memory storage if not provided
    this.dbService = dbService || new DatabaseService(DatabaseFactory.create('memory'));
    this.memoryService = memoryService || new MemoryRetrievalService(this.dbService);
    this.messageProcessor = messageProcessor || new MessageProcessor();
    this.lifeSimulationService = lifeSimulationService || new LifeSimulationService(this.dbService, this, this.memoryService);
  }

  /**
   * Create a new conversation
   */
  async createConversation(
    characterId: string,
    userId: string,
    title: string,
    initialContext?: Partial<ChatContext>
  ): Promise<Conversation> {
    const conversation: Omit<Conversation, 'id'> = {
      characterId,
      userId,
      title,
      startedAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 0,
      status: 'active',
      tags: [],
      participants: [{
        userId,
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

    // Create conversation in database
    const createdConversation = await this.dbService.createConversation(conversation);

    // Initialize context if provided
    if (initialContext) {
      await this.initializeConversationContext(createdConversation.id, initialContext);
    }

    return createdConversation;
  }

  /**
   * Add a message to a conversation
   */
  async addMessage(
    conversationId: string,
    message: Omit<ChatMessage, 'id' | 'conversationId' | 'timestamp'>
  ): Promise<ChatMessage> {
    const fullMessage: Omit<ChatMessage, 'id'> = {
      ...message,
      conversationId,
      timestamp: new Date()
    };

    // Create message in database
    const createdMessage = await this.dbService.createChatMessage(fullMessage);

    // Update conversation metadata
    await this.updateConversationAfterMessage(conversationId, createdMessage);

    // Update context with new message
    await this.updateContextWithMessage(conversationId, createdMessage);

    return createdMessage;
  }

  /**
   * Get conversation messages with pagination
   */
  async getConversationMessages(
    conversationId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<ChatMessage[]> {
    const messages = await this.dbService.getChatMessagesByConversation(conversationId, limit, offset);
    return messages || [];
  }

  /**
   * Get conversation context for AI processing
   */
  async getConversationContext(
    conversationId: string,
    characterId: string,
    messageCount: number = 10
  ): Promise<ChatContext> {
    const messages = await this.getConversationMessages(conversationId, messageCount);

    // Get character and recent memories
    const character = await this.dbService.getCharacter(characterId);
    if (!character) {
      throw new Error('Character not found');
    }

    // Get fuzzy memories for context
    const recentTopics = this.extractTopicsFromMessages(messages);
    let fuzzyMemories: any = [];
    try {
      fuzzyMemories = await this.memoryService.createChatContext(characterId, recentTopics, 5);
    } catch (error) {
      console.warn('Failed to retrieve fuzzy memories for context:', error);
      // Continue with empty fuzzy memories
      fuzzyMemories = [];
    }

    // Calculate conversation state
    const conversationState = this.calculateConversationState(messages);

    // Calculate relationship context
    const relationshipContext = this.calculateRelationshipContext(characterId, messages);

    // Build context window
    const contextWindow = this.buildContextWindow(messages);

    return {
      personality: character.personality,
      emotionalState: this.calculateEmotionalState(messages),
      recentMemories: character.memories.slice(-5),
      currentSituation: conversationState.topic,
      conversationState,
      fuzzyMemories: [], // Would be populated from fuzzy memory system
      contextWindow
    };
  }

  /**
    * Process a message through the message processing pipeline
    */
   async processMessage(
     conversationId: string,
     userMessage: ChatMessage,
     character: Character,
     options: ProcessingOptions = {}
   ): Promise<AIProcessingResponse> {
     // Get conversation and message history
     const conversation = await this.getConversation(conversationId);
     if (!conversation) {
       throw new Error('Conversation not found');
     }

     const messageHistory = await this.getConversationMessages(conversationId, 20); // Last 20 messages

     // Process message through pipeline
     const result = await this.messageProcessor.processMessage(
       userMessage,
       character,
       conversation,
       messageHistory,
       {
         validate: true,
         sanitize: true,
         route: true,
         includeMetadata: true,
         fallbackOnError: true,
         maxRetries: 2,
         ...options
       }
     );

     if (!result.success) {
       throw new Error(`Message processing failed: ${result.errors.join(', ')}`);
     }

     // Add processed user message to conversation
     await this.addMessage(conversationId, result.message);

      // Add AI response to conversation if available
      if (result.aiResponse) {
        const aiMessage = await this.addMessage(conversationId, {
          characterId: character.id,
          userId: userMessage.userId,
          content: result.aiResponse.content,
          sender: 'character',
          messageType: result.aiResponse.messageType,
          context: result.message.context,
          metadata: {
            processingTime: result.aiResponse.processingMetadata.processingTime,
            confidence: result.aiResponse.confidence,
            tokensUsed: result.aiResponse.processingMetadata.tokensUsed,
            modelUsed: result.aiResponse.processingMetadata.model,
            personalityInfluence: result.aiResponse.decisionFactors
              .filter(f => f.type === 'personality')
              .reduce((acc, f) => ({ ...acc, [f.factor]: f.weight }), {}),
            memoryInfluence: result.aiResponse.memoryReferences,
            emotionalTriggers: result.aiResponse.emotionalState.secondaryEmotions,
            decisionFactors: result.aiResponse.decisionFactors
          }
        });

        // Process chat interaction for life simulation
        try {
          const lifeEvents = await this.lifeSimulationService.processChatInteraction(
            character.id,
            {
              conversationId,
              message: userMessage.content,
              emotionalImpact: result.aiResponse.emotionalState.valence,
              relationshipImpact: this.calculateRelationshipImpact(result.aiResponse),
              topics: this.extractTopicsFromMessage(userMessage.content)
            }
          );

          // Store life events as memories for future reference
          if (lifeEvents.length > 0) {
            await this.storeLifeEventsAsMemories(character.id, lifeEvents);
          }
        } catch (error) {
          console.warn('Failed to process life simulation for chat interaction:', error);
          // Don't fail the entire message processing if life simulation fails
        }
      }

      return result.aiResponse!;
   }

  /**
   * Analyze conversation for insights
   */
  async analyzeConversation(conversationId: string): Promise<ConversationAnalysis> {
    const messages = await this.getConversationMessages(conversationId, 1000); // Get all messages
    const conversation = await this.getConversation(conversationId);

    const analysis: ConversationAnalysis = {
      conversationId,
      duration: (conversation.lastMessageAt.getTime() - conversation.startedAt.getTime()) / (1000 * 60), // minutes
      messageCount: messages.length,
      averageMessageLength: messages.length > 0 ? messages.reduce((sum, msg) => sum + msg.content.length, 0) / messages.length : 0,
      emotionalVariability: this.calculateEmotionalVariability(messages),
      topicCoherence: this.calculateTopicCoherence(messages),
      memoryIntegration: this.calculateMemoryIntegration(messages),
      relationshipDevelopment: this.calculateRelationshipDevelopment(messages),
      keyInsights: this.extractKeyInsights(messages),
      recommendations: this.generateRecommendations(messages)
    };

    return analysis;
  }

  // Private helper methods

  private async initializeConversationContext(
    conversationId: string,
    initialContext: Partial<ChatContext>
  ): Promise<void> {
    // Implementation for initializing conversation context
    // This would store initial context in database
  }

  private async updateConversationAfterMessage(
    conversationId: string,
    message: ChatMessage
  ): Promise<void> {
    // Update conversation metadata
    const conversation = await this.getConversation(conversationId);
    if (conversation) {
      conversation.lastMessageAt = message.timestamp;
      conversation.messageCount++;
      // Update other metadata as needed
    }
  }

  private async updateContextWithMessage(
    conversationId: string,
    message: ChatMessage
  ): Promise<void> {
    // Update conversation context based on new message
    // This would update emotional state, conversation state, etc.
  }

  private extractTopicsFromMessages(messages: ChatMessage[]): string[] {
    // Extract topics from recent messages
    const topics = new Set<string>();
    if (!messages || messages.length === 0) {
      return [];
    }
    
    messages.slice(-5).forEach(msg => {
      // Simple topic extraction - in real implementation would use NLP
      const words = msg.content.toLowerCase().split(/\s+/);
      words.forEach(word => {
        if (word.length > 4) topics.add(word);
      });
    });
    return Array.from(topics);
  }

  private calculateConversationState(messages: ChatMessage[]): ConversationState {
    const recentMessages = messages.slice(-10);
    const topic = this.extractTopicsFromMessages(recentMessages)[0] || 'general';

    return {
      topic,
      depth: Math.min(messages.length / 10, 10),
      engagement: this.calculateEngagement(recentMessages),
      lastActivity: messages[messages.length - 1]?.timestamp || new Date(),
      turnCount: messages.length,
      dominantEmotion: this.calculateDominantEmotion(recentMessages),
      relationshipContext: {
        trust: 0.5, // Would be calculated from message analysis
        familiarity: messages.length / 100,
        rapport: 0.5,
        tension: 0.1,
        recentInteractions: []
      }
    };
  }

  private calculateRelationshipContext(characterId: string, messages: ChatMessage[]): RelationshipContext {
    // Calculate relationship context from message patterns
    return {
      trust: 0.5,
      familiarity: messages.length / 100,
      rapport: 0.5,
      tension: 0.1,
      recentInteractions: []
    };
  }

  private buildContextWindow(messages: ChatMessage[]): ContextWindow {
    const recentMessages = messages.slice(-20); // Last 20 messages for context

    return {
      messages: recentMessages,
      maxTokens: 4000,
      currentTokens: this.estimateTokens(recentMessages),
      keyPoints: this.extractKeyPoints(recentMessages)
    };
  }

  private calculateEmotionalState(messages: ChatMessage[]): EmotionalState {
    // Calculate current emotional state from recent messages
    return {
      primaryMood: 'neutral',
      intensity: 0.5,
      secondaryEmotions: ['curious', 'engaged'],
      triggers: [],
      stability: 0.7,
      valence: 0.2,
      arousal: 0.4
    };
  }

  private calculateEngagement(messages: ChatMessage[]): number {
    // Calculate user engagement based on message frequency and length
    const recentMessages = messages.slice(-10);
    const avgLength = recentMessages.reduce((sum, msg) => sum + msg.content.length, 0) / recentMessages.length;
    const frequency = recentMessages.length / Math.max(1, (Date.now() - recentMessages[0]?.timestamp.getTime()) / (1000 * 60 * 60)); // messages per hour

    return Math.min((avgLength / 100 + frequency / 10) / 2, 1);
  }

  private calculateDominantEmotion(messages: ChatMessage[]): string {
    // Simple emotion detection - would use NLP in real implementation
    const emotions = ['happy', 'sad', 'angry', 'excited', 'calm'];
    return emotions[Math.floor(Math.random() * emotions.length)];
  }

  private estimateTokens(messages: ChatMessage[]): number {
    // Rough token estimation
    return messages.reduce((sum, msg) => sum + msg.content.split(/\s+/).length, 0);
  }

  private extractKeyPoints(messages: ChatMessage[]): string[] {
    // Extract key conversation points
    return messages
      .filter(msg => msg.content.length > 50)
      .slice(-5)
      .map(msg => msg.content.substring(0, 100) + '...');
  }



  private calculateEmotionalVariability(messages: ChatMessage[]): number {
    // Calculate how much emotions vary throughout conversation
    return 0.5; // Mock value
  }

  private calculateTopicCoherence(messages: ChatMessage[]): number {
    // Calculate how coherent the conversation topics are
    return 0.7; // Mock value
  }

  private calculateMemoryIntegration(messages: ChatMessage[]): number {
    // Calculate how well memories are integrated into conversation
    return 0.6; // Mock value
  }

  private calculateRelationshipDevelopment(messages: ChatMessage[]): any[] {
    // Calculate relationship changes throughout conversation
    return [];
  }

  private extractKeyInsights(messages: ChatMessage[]): string[] {
    // Extract key insights from conversation
    return [
      'User shows interest in personal stories',
      'Conversation flows naturally',
      'Good emotional engagement'
    ];
  }

  private generateRecommendations(messages: ChatMessage[]): string[] {
    // Generate recommendations for improving conversation
    return [
      'Continue exploring personal topics',
      'Ask more open-ended questions',
      'Reference shared interests'
    ];
  }

  private async getConversation(conversationId: string): Promise<Conversation> {
    // Get conversation from database
    const conversation = await this.dbService.getConversation(conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }
    return conversation;
  }

  // Life simulation integration methods
  private calculateRelationshipImpact(aiResponse: AIProcessingResponse): number {
    // Calculate relationship impact based on AI response emotional state
    const valence = aiResponse.emotionalState.valence;
    const arousal = aiResponse.emotionalState.arousal;

    // Positive valence with moderate arousal indicates good relationship building
    if (valence > 0.3 && arousal > 0.2 && arousal < 0.8) {
      return 0.1; // Small positive relationship boost
    } else if (valence < -0.3) {
      return -0.05; // Small negative relationship impact
    }

    return 0; // Neutral impact
  }

  private extractTopicsFromMessage(message: string): string[] {
    // Extract topics from a single message
    const topics = new Set<string>();
    const words = message.toLowerCase().split(/\s+/);

    // Simple topic extraction - look for nouns and important words
    words.forEach(word => {
      // Remove punctuation and filter for meaningful words
      const cleanWord = word.replace(/[^\w]/g, '');
      if (cleanWord.length > 3 && !['that', 'this', 'with', 'from', 'they', 'have', 'been', 'were'].includes(cleanWord)) {
        topics.add(cleanWord);
      }
    });

    return Array.from(topics).slice(0, 5); // Limit to 5 topics
  }

  private async storeLifeEventsAsMemories(characterId: string, lifeEvents: LifeEvent[]): Promise<void> {
    // Convert significant life events to searchable memories using the memory service
    for (const event of lifeEvents) {
      try {
        await this.memoryService.processLifeEventForMemory(characterId, event);
      } catch (error) {
        console.warn(`Failed to process life event ${event.id} for memory:`, error);
        // Continue processing other events
      }
    }
  }

  private calculateEmotionalImpactFromEvent(event: LifeEvent): number {
    // Calculate emotional impact based on event type
    switch (event.type) {
      case 'emotional_event':
        return event.impact?.emotionalImpact || 0.5;
      case 'relationship_update':
        return 0.3; // Moderate emotional impact
      case 'health_change':
        return event.impact?.severity === 'severe' ? 0.8 : 0.4;
      case 'personality_evolution':
        return 0.2; // Subtle emotional impact
      case 'milestone':
        return 0.6; // Significant but positive
      default:
        return 0.3; // Default moderate impact
    }
  }
}

/**
 * Factory function to create chat service
 */
export function createChatService(
  dbService: DatabaseService,
  memoryService: MemoryRetrievalService
): ChatService {
  return new ChatService(dbService, memoryService);
}