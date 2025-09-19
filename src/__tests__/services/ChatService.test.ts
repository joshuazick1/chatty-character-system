import { ChatService, createChatService } from '../../services/ChatService';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import {
  ChatMessage,
  Conversation,
  ChatContext,
  Character,
  ConversationAnalysis,
  AIProcessingResponse,
  EmotionalState,
  MessageMetadata,
  ConversationState,
  ContextWindow,
  RelationshipContext
} from '../../types';

// Mock dependencies
jest.mock('../../services/MemoryRetrievalService');
jest.mock('../../services/MessageProcessor');
jest.mock('../../services/LifeSimulationService');

let mockDb: any;

beforeEach(() => {
  // Create a proper mock database
  mockDb = {
    createConversation: jest.fn(),
    getConversation: jest.fn(),
    updateConversation: jest.fn(),
    addChatMessage: jest.fn(),
    getChatMessages: jest.fn(),
    getChatMessagesByConversation: jest.fn(),
    getCharacter: jest.fn(),
    clearAll: jest.fn().mockResolvedValue(undefined)
  };
});

afterEach(async () => {
  await mockDb.clearAll();
  jest.clearAllMocks();
});

// Helper functions for creating mock data
const createMockChatContext = (): ChatContext => ({
  personality: {
    traits: { openness: 0.7, conscientiousness: 0.6 },
    values: ['Honesty'],
    motivations: ['Help others'],
    fears: ['Failure'],
    goals: ['Success']
  },
  emotionalState: {
    primaryMood: 'neutral',
    intensity: 0.5,
    secondaryEmotions: ['calm'],
    triggers: [],
    stability: 0.8,
    valence: 0.0,
    arousal: 0.3
  },
  recentMemories: [],
  currentSituation: 'casual_chat',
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
    keyPoints: ['Introduction'],
    summary: 'Starting conversation'
  }
});

const createMockMessageMetadata = (): MessageMetadata => ({
  processingTime: 100,
  confidence: 0.9,
  tokensUsed: 25,
  modelUsed: 'gpt-4',
  personalityInfluence: { openness: 0.1 },
  memoryInfluence: [],
  emotionalTriggers: [],
  decisionFactors: []
});

// Initialize test data at module level
const testCharacter: Character = {
  id: 'test-character-1',
  userId: 'test-user-1',
  name: 'Test Character',
  age: 25,
  gender: 'female',
  personality: {
    traits: {
      openness: 0.7,
      conscientiousness: 0.6,
      extraversion: 0.8,
      agreeableness: 0.7,
      neuroticism: 0.3
    },
    values: ['Honesty', 'Compassion'],
    motivations: ['Help others', 'Learn new things'],
    fears: ['Failure'],
    goals: ['Career success', 'Strong relationships']
  },
  physical: {
    height: 165,
    weight: 60,
    build: 'mesomorph',
    hair: {
      color: 'brown',
      style: 'long',
      length: 'shoulder'
    },
    eyes: {
      color: 'blue',
      shape: 'round'
    },
    skin: {
      tone: 'fair',
      type: 'normal'
    },
    measurements: {},
    health: {
      overall: 0.85,
      fitness: 0.8,
      energy: 0.9,
      conditions: []
    },
    injuries: [],
    adaptations: [],
    functionalCapabilities: {
      mobility: 100,
      strength: 80,
      dexterity: 85,
      endurance: 75,
      sensory: 100,
      limitations: [],
      adaptations: []
    }
  },
  relationships: [],
  memories: [],
  createdAt: new Date(),
  updatedAt: new Date()
};

const testConversation: Conversation = {
  id: 'test-conversation-1',
  characterId: testCharacter.id,
  userId: testCharacter.userId,
  title: 'Test Conversation',
  startedAt: new Date(),
  lastMessageAt: new Date(),
  messageCount: 0,
  status: 'active',
  tags: [],
  participants: [{
    userId: testCharacter.userId,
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

// Declare variables in outer scope for nested describe access
let chatService: ChatService;
let mockMemoryService: any;
let mockMessageProcessor: any;
let mockLifeSimulationService: any;

describe('ChatService', () => {

  beforeEach(() => {
    // Clear mocks
    jest.clearAllMocks();

    // Create mock services
    mockMemoryService = {
      createChatContext: jest.fn(),
      processLifeEventForMemory: jest.fn()
    };

    mockMessageProcessor = {
      processMessage: jest.fn()
    };

    mockLifeSimulationService = {
      processChatInteraction: jest.fn()
    };

    // Mock database methods
    mockDb.createConversation = jest.fn().mockResolvedValue(testConversation);
    mockDb.getConversation = jest.fn().mockResolvedValue(testConversation);
    mockDb.createChatMessage = jest.fn().mockImplementation((message) => ({
      ...message,
      id: 'msg-' + Date.now(),
      timestamp: new Date()
    }));
    mockDb.getChatMessagesByConversation = jest.fn().mockResolvedValue([]);
    mockDb.getCharacter = jest.fn().mockResolvedValue(testCharacter);

    // Create service with mocks
    chatService = new ChatService(
      mockDb,
      mockMemoryService,
      mockMessageProcessor,
      mockLifeSimulationService
    );
  });

  describe('createConversation', () => {
    it('should create a new conversation with basic parameters', async () => {
      const result = await chatService.createConversation(
        testCharacter.id,
        testCharacter.userId,
        'Test Conversation'
      );

      expect(result).toBeDefined();
      expect(result.characterId).toBe(testCharacter.id);
      expect(result.userId).toBe(testCharacter.userId);
      expect(result.title).toBe('Test Conversation');
      expect(result.status).toBe('active');
      expect(result.messageCount).toBe(0);
      expect(mockDb.createConversation).toHaveBeenCalledWith(
        expect.objectContaining({
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          title: 'Test Conversation',
          status: 'active'
        })
      );
    });

    it('should create conversation with initial context', async () => {
      const initialContext: Partial<ChatContext> = {
        personality: testCharacter.personality,
        currentSituation: 'casual_chat'
      };

      const result = await chatService.createConversation(
        testCharacter.id,
        testCharacter.userId,
        'Context Conversation',
        initialContext
      );

      expect(result).toBeDefined();
      expect(mockDb.createConversation).toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      mockDb.createConversation.mockRejectedValue(new Error('Database error'));

      await expect(chatService.createConversation(
        testCharacter.id,
        testCharacter.userId,
        'Error Conversation'
      )).rejects.toThrow('Database error');
    });
  });

  describe('addMessage', () => {
    it('should add a message to conversation successfully', async () => {
      const messageData = {
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Hello, how are you?',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      const mockCreatedMessage: ChatMessage = {
        id: 'msg-1',
        conversationId: testConversation.id,
        ...messageData,
        timestamp: new Date()
      };

      mockDb.createChatMessage.mockResolvedValue(mockCreatedMessage);

      const result = await chatService.addMessage(testConversation.id, messageData);

      expect(result).toBeDefined();
      expect(result.content).toBe(messageData.content);
      expect(result.sender).toBe('user');
      expect(result.conversationId).toBe(testConversation.id);
      expect(mockDb.createChatMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          ...messageData,
          conversationId: testConversation.id,
          timestamp: expect.any(Date)
        })
      );
    });

    it('should update conversation metadata after adding message', async () => {
      const messageData = {
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Test message',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      const mockCreatedMessage: ChatMessage = {
        id: 'msg-1',
        conversationId: testConversation.id,
        ...messageData,
        timestamp: new Date()
      };

      mockDb.createChatMessage.mockResolvedValue(mockCreatedMessage);

      await chatService.addMessage(testConversation.id, messageData);

      expect(mockDb.getConversation).toHaveBeenCalledWith(testConversation.id);
    });

    it('should handle message creation errors', async () => {
      mockDb.createChatMessage.mockRejectedValue(new Error('Message creation failed'));

      const messageData = {
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Test message',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      await expect(chatService.addMessage(testConversation.id, messageData))
        .rejects.toThrow('Message creation failed');
    });
  });

  describe('getConversationMessages', () => {
    it('should retrieve messages with default pagination', async () => {
      const mockMessages: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'Hello',
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        }
      ];

      mockDb.getChatMessagesByConversation.mockResolvedValue(mockMessages);

      const result = await chatService.getConversationMessages(testConversation.id);

      expect(result).toEqual(mockMessages);
      expect(mockDb.getChatMessagesByConversation).toHaveBeenCalledWith(testConversation.id, 50, 0);
    });

    it('should retrieve messages with custom pagination', async () => {
      const mockMessages: ChatMessage[] = [];
      mockDb.getChatMessagesByConversation.mockResolvedValue(mockMessages);

      const result = await chatService.getConversationMessages(testConversation.id, 20, 10);

      expect(result).toEqual(mockMessages);
      expect(mockDb.getChatMessagesByConversation).toHaveBeenCalledWith(testConversation.id, 20, 10);
    });
  });

  describe('getConversationContext', () => {
    it('should build comprehensive conversation context', async () => {
      const mockMessages: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'Hello, how are you doing?',
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        }
      ];

      mockDb.getChatMessagesByConversation.mockResolvedValue(mockMessages);
      mockMemoryService.createChatContext.mockResolvedValue([]);

      const result = await chatService.getConversationContext(
        testConversation.id,
        testCharacter.id,
        10
      );

      expect(result).toBeDefined();
      expect(result.personality).toEqual(testCharacter.personality);
      expect(result.recentMemories).toEqual([]);
      expect(result.contextWindow).toBeDefined();
      expect(result.conversationState).toBeDefined();
      expect(mockDb.getChatMessagesByConversation).toHaveBeenCalledWith(testConversation.id, 10, 0);
      expect(mockMemoryService.createChatContext).toHaveBeenCalled();
    });

    it('should handle character not found error', async () => {
      mockDb.getCharacter.mockResolvedValue(null);

      await expect(chatService.getConversationContext(
        testConversation.id,
        'nonexistent-character',
        10
      )).rejects.toThrow('Character not found');
    });

    it('should handle empty message history', async () => {
      mockDb.getChatMessagesByConversation.mockResolvedValue([]);
      mockMemoryService.createChatContext.mockResolvedValue([]);

      const result = await chatService.getConversationContext(
        testConversation.id,
        testCharacter.id,
        10
      );

      expect(result).toBeDefined();
      expect(result.contextWindow.messages).toEqual([]);
    });
  });

  describe('processMessage', () => {
    const userMessage: ChatMessage = {
      id: 'user-msg-1',
      conversationId: testConversation.id,
      characterId: testCharacter.id,
      userId: testCharacter.userId,
      content: 'Hello, how are you?',
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: createMockChatContext(),
      metadata: createMockMessageMetadata()
    };

    const mockProcessingResult = {
      success: true,
      message: userMessage,
      aiResponse: {
        content: 'I\'m doing well, thank you!',
        messageType: 'text',
        confidence: 0.9,
        emotionalState: {
          primaryMood: 'happy',
          intensity: 0.7,
          secondaryEmotions: ['grateful'],
          triggers: [],
          stability: 0.8,
          valence: 0.6,
          arousal: 0.4
        },
        decisionFactors: [],
        memoryReferences: [],
        processingMetadata: {
          processingTime: 150,
          tokensUsed: 45,
          model: 'gpt-4'
        }
      },
      processingTime: 150,
      errors: [],
      warnings: []
    };

    it('should process message through complete pipeline', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue(mockProcessingResult);
      mockLifeSimulationService.processChatInteraction.mockResolvedValue([]);

      const result = await chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter
      );

      expect(result).toBeDefined();
      expect(result.content).toBe('I\'m doing well, thank you!');
      expect(result.confidence).toBe(0.9);
      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        userMessage,
        testCharacter,
        testConversation,
        expect.any(Array),
        expect.objectContaining({
          validate: true,
          sanitize: true,
          route: true,
          includeMetadata: true,
          fallbackOnError: true,
          maxRetries: 2
        })
      );
      expect(mockLifeSimulationService.processChatInteraction).toHaveBeenCalled();
    });

    it('should handle processing failures', async () => {
      const failedResult = {
        ...mockProcessingResult,
        success: false,
        errors: ['Validation failed', 'Processing error']
      };

      mockMessageProcessor.processMessage.mockResolvedValue(failedResult);

      await expect(chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter
      )).rejects.toThrow('Message processing failed: Validation failed, Processing error');
    });

    it('should handle conversation not found', async () => {
      mockDb.getConversation.mockResolvedValue(null);

      await expect(chatService.processMessage(
        'nonexistent-conversation',
        userMessage,
        testCharacter
      )).rejects.toThrow('Conversation not found');
    });

    it('should process message with custom options', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue(mockProcessingResult);
      mockLifeSimulationService.processChatInteraction.mockResolvedValue([]);

      const customOptions = {
        validate: false,
        sanitize: false,
        maxRetries: 5
      };

      await chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter,
        customOptions
      );

      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        userMessage,
        testCharacter,
        testConversation,
        expect.any(Array),
        expect.objectContaining({
          validate: false,
          sanitize: false,
          route: true,
          includeMetadata: true,
          fallbackOnError: true,
          maxRetries: 5
        })
      );
    });

    it('should handle life simulation processing errors gracefully', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue(mockProcessingResult);
      mockLifeSimulationService.processChatInteraction.mockRejectedValue(
        new Error('Life simulation error')
      );

      // Should not throw, just log warning
      const result = await chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter
      );

      expect(result).toBeDefined();
      expect(result.content).toBe('I\'m doing well, thank you!');
    });
  });

  describe('analyzeConversation', () => {
    it('should analyze conversation comprehensively', async () => {
      const mockMessages: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'Hello, how are you doing today?',
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(Date.now() - 60000), // 1 minute ago
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        },
        {
          id: 'msg-2',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'I\'m doing well, thank you for asking!',
          sender: 'character',
          messageType: 'text',
          timestamp: new Date(),
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        }
      ];

      mockDb.getChatMessagesByConversation.mockResolvedValue(mockMessages);

      const result = await chatService.analyzeConversation(testConversation.id);

      expect(result).toBeDefined();
      expect(result.conversationId).toBe(testConversation.id);
      expect(result.messageCount).toBe(2);
      expect(result.averageMessageLength).toBeGreaterThan(0);
      expect(result.keyInsights).toBeDefined();
      expect(result.recommendations).toBeDefined();
      expect(mockDb.getChatMessagesByConversation).toHaveBeenCalledWith(testConversation.id, 1000, 0);
    });

    it('should handle empty conversations', async () => {
      mockDb.getChatMessagesByConversation.mockResolvedValue([]);

      const result = await chatService.analyzeConversation(testConversation.id);

      expect(result.messageCount).toBe(0);
      expect(result.averageMessageLength).toBe(0); // Empty conversation
    });

    it('should calculate conversation metrics correctly', async () => {
      const fiveMinutesAgo = new Date(Date.now() - 300000); // 5 minutes ago
      const now = new Date();

      const mockMessages: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'Short message',
          sender: 'user',
          messageType: 'text',
          timestamp: fiveMinutesAgo,
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        },
        {
          id: 'msg-2',
          conversationId: testConversation.id,
          characterId: testCharacter.id,
          userId: testCharacter.userId,
          content: 'This is a much longer message with more content to analyze',
          sender: 'character',
          messageType: 'text',
          timestamp: now,
          context: createMockChatContext(),
          metadata: createMockMessageMetadata()
        }
      ];

      // Mock conversation with proper timestamps
      const mockConversationWithDuration = {
        ...testConversation,
        startedAt: fiveMinutesAgo,
        lastMessageAt: now
      };

      mockDb.getConversation.mockResolvedValue(mockConversationWithDuration);

      mockDb.getChatMessagesByConversation.mockResolvedValue(mockMessages);

      const result = await chatService.analyzeConversation(testConversation.id);

      expect(result.messageCount).toBe(2);
      expect(result.averageMessageLength).toBeGreaterThan(10);
      expect(result.duration).toBeGreaterThan(4); // At least 5 minutes
    });
  });

  describe('Factory Function', () => {
    it('should create service with default dependencies', () => {
      const service = createChatService(mockDb, mockMemoryService);
      expect(service).toBeInstanceOf(ChatService);
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors', async () => {
      mockDb.getChatMessagesByConversation.mockRejectedValue(new Error('Database connection failed'));

      await expect(chatService.getConversationMessages('test-conversation'))
        .rejects.toThrow('Database connection failed');
    });

    it('should handle memory service errors gracefully', async () => {
      mockMemoryService.createChatContext.mockRejectedValue(new Error('Memory service error'));

      mockDb.getChatMessagesByConversation.mockResolvedValue([]);

      // Should not throw, just log error
      const result = await chatService.getConversationContext(
        testConversation.id,
        testCharacter.id
      );

      expect(result).toBeDefined();
    });

    it('should handle message processor errors', async () => {
      mockMessageProcessor.processMessage.mockRejectedValue(new Error('Processor error'));

      const userMessage: ChatMessage = {
        id: 'user-msg-1',
        conversationId: testConversation.id,
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Test message',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      await expect(chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter
      )).rejects.toThrow('Processor error');
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle complete conversation flow', async () => {
      // Create conversation
      const conversation = await chatService.createConversation(
        testCharacter.id,
        testCharacter.userId,
        'Integration Test'
      );

      // Add user message
      const userMessageData = {
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Hello!',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      const userMessage: ChatMessage = {
        id: 'user-msg-1',
        conversationId: conversation.id,
        ...userMessageData,
        timestamp: new Date()
      };

      mockDb.createChatMessage.mockResolvedValue(userMessage);

      await chatService.addMessage(conversation.id, userMessageData);

      // Process message
      const mockProcessingResult = {
        success: true,
        message: userMessage,
        aiResponse: {
          content: 'Hi there!',
          messageType: 'text',
          confidence: 0.95,
          emotionalState: {
            primaryMood: 'friendly',
            intensity: 0.6,
            secondaryEmotions: ['welcoming'],
            triggers: [],
            stability: 0.9,
            valence: 0.7,
            arousal: 0.3
          },
          decisionFactors: [],
          memoryReferences: [],
          processingMetadata: {
            processingTime: 120,
            tokensUsed: 25,
            model: 'gpt-4'
          }
        },
        processingTime: 120,
        errors: [],
        warnings: []
      };

      mockMessageProcessor.processMessage.mockResolvedValue(mockProcessingResult);
      mockLifeSimulationService.processChatInteraction.mockResolvedValue([]);

      const aiResponse = await chatService.processMessage(
        conversation.id,
        userMessage,
        testCharacter
      );

      expect(aiResponse.content).toBe('Hi there!');
      expect(aiResponse.confidence).toBe(0.95);

      // Mock getConversationMessages to return the user message
      mockDb.getChatMessagesByConversation.mockResolvedValue([userMessage]);

      // Get conversation messages
      const messages = await chatService.getConversationMessages(conversation.id);
      expect(messages.length).toBeGreaterThanOrEqual(1);

      // Analyze conversation
      const analysis = await chatService.analyzeConversation(conversation.id);
      expect(analysis.messageCount).toBeGreaterThan(0);
    });

    it('should handle memory integration during message processing', async () => {
      const userMessage: ChatMessage = {
        id: 'user-msg-1',
        conversationId: testConversation.id,
        characterId: testCharacter.id,
        userId: testCharacter.userId,
        content: 'Remember when we talked about travel?',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: createMockChatContext(),
        metadata: createMockMessageMetadata()
      };

      const mockProcessingResult = {
        success: true,
        message: userMessage,
        aiResponse: {
          content: 'Yes, I remember our conversation about travel plans!',
          messageType: 'text',
          confidence: 0.88,
          emotionalState: {
            primaryMood: 'nostalgic',
            intensity: 0.5,
            secondaryEmotions: ['reflective'],
            triggers: ['memory'],
            stability: 0.8,
            valence: 0.4,
            arousal: 0.2
          },
          decisionFactors: [],
          memoryReferences: ['travel-conversation-2024'],
          processingMetadata: {
            processingTime: 180,
            tokensUsed: 67,
            model: 'gpt-4'
          }
        },
        processingTime: 180,
        errors: [],
        warnings: []
      };

      mockMessageProcessor.processMessage.mockResolvedValue(mockProcessingResult);
      mockLifeSimulationService.processChatInteraction.mockResolvedValue([
        {
          id: 'life-event-1',
          characterId: testCharacter.id,
          type: 'emotional_event',
          description: 'User mentioned travel memories',
          impact: { emotional: 0.3 },
          timestamp: new Date(),
          importance: 0.6
        }
      ]);

      await chatService.processMessage(
        testConversation.id,
        userMessage,
        testCharacter
      );

      expect(mockMemoryService.processLifeEventForMemory).toHaveBeenCalled();
    });
  });
});