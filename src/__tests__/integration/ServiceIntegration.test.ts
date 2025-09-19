import { ChatService } from '../../services/ChatService';
import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { ChatMessage, Character, Conversation } from '../../types';

describe('Service Integration Tests', () => {
  let chatService: ChatService;
  let dbService: DatabaseService;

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

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);

    // Initialize chat service
    chatService = new ChatService(dbService);

    // Setup initial data - use the created character (which may have a different ID)
    const createdCharacter = await dbService.createCharacter(mockCharacter);
    mockCharacter.id = createdCharacter.id; // Update the mock with the actual ID
  });

  describe('ChatService Integration', () => {
    it('should create conversation and add messages', async () => {
      // Create a conversation
      const conversation = await chatService.createConversation(mockCharacter.id, 'user-1', 'Test Conversation');

      expect(conversation).toBeDefined();
      expect(conversation.characterId).toBe(mockCharacter.id);
      expect(conversation.title).toBe('Test Conversation');

      // Add a message to the conversation
      const messageData = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'Hello!',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: mockMessage.context,
        metadata: mockMessage.metadata
      };

      const message = await chatService.addMessage(conversation.id, messageData);

      expect(message).toBeDefined();
      expect(message.content).toBe('Hello!');
      expect(message.sender).toBe('user');
    });

    it('should retrieve conversation messages', async () => {
      // Create conversation and add messages
      const conversation = await chatService.createConversation(mockCharacter.id, 'user-1', 'Test Conversation');

      const message1 = await chatService.addMessage(conversation.id, {
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'First message',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: mockMessage.context,
        metadata: mockMessage.metadata
      });

      const message2 = await chatService.addMessage(conversation.id, {
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'Second message',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: mockMessage.context,
        metadata: mockMessage.metadata
      });

      // Retrieve messages
      const messages = await chatService.getConversationMessages(conversation.id);

      expect(messages).toHaveLength(2);
      expect(messages[0].content).toBe('First message');
      expect(messages[1].content).toBe('Second message');
    });

    it('should handle conversation context building', async () => {
      // Create conversation and add messages
      const conversation = await chatService.createConversation(mockCharacter.id, 'user-1', 'Test Conversation');

      await chatService.addMessage(conversation.id, {
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'Hello there!',
        sender: 'user' as const,
        messageType: 'text' as const,
        context: mockMessage.context,
        metadata: mockMessage.metadata
      });

      // Verify character exists
      const character = await dbService.getCharacter(mockCharacter.id);
      expect(character).toBeDefined();
      expect(character!.id).toBe(mockCharacter.id);

      // Get conversation context
      const context = await chatService.getConversationContext(conversation.id, mockCharacter.id);

      expect(context).toBeDefined();
      expect(context.personality).toBeDefined();
      expect(context.emotionalState).toBeDefined();
      expect(context.conversationState).toBeDefined();
    });
  });
});