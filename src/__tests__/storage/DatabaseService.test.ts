import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { Character, User, Memory, Relationship, ChatMessage, Conversation, AuthToken, LifeEvent, AutonomousAction, SimulationStatus } from '../../types';

// Mock the storage implementations
jest.mock('../../storage/InMemoryStorage');

describe('DatabaseService', () => {
  let dbService: DatabaseService;
  let mockStorage: jest.Mocked<InMemoryStorage>;

  const mockCharacter: Omit<Character, 'id' | 'createdAt' | 'updatedAt'> = {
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
    relationships: []
  };

  const mockUser: Omit<User, 'id' | 'createdAt' | 'lastLogin'> = {
    email: 'test@example.com',
    username: 'testuser',
    password: 'hashedpassword123'
  };

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create mock storage
    mockStorage = new InMemoryStorage() as jest.Mocked<InMemoryStorage>;

    // Create database service
    dbService = new DatabaseService(mockStorage);
  });

  describe('Initialization', () => {
    it('should initialize with provided storage', () => {
      expect(dbService).toBeDefined();
    });

    it('should create database service with provided storage', () => {
      const storage = new InMemoryStorage();
      const service = new DatabaseService(storage);
      expect(service).toBeDefined();
    });
  });

  describe('Character Operations', () => {
    it('should delegate createCharacter to storage', async () => {
      const expectedCharacter: Character = {
        ...mockCharacter,
        id: 'char-1',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockStorage.createCharacter.mockResolvedValue(expectedCharacter);

      const result = await dbService.createCharacter(mockCharacter);

      expect(mockStorage.createCharacter).toHaveBeenCalledWith(mockCharacter);
      expect(result).toEqual(expectedCharacter);
    });

    it('should delegate getCharacter to storage', async () => {
      const expectedCharacter: Character = {
        ...mockCharacter,
        id: 'char-1',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      mockStorage.getCharacter.mockResolvedValue(expectedCharacter);

      const result = await dbService.getCharacter('char-1');

      expect(mockStorage.getCharacter).toHaveBeenCalledWith('char-1');
      expect(result).toEqual(expectedCharacter);
    });

    it('should delegate getCharactersByUser to storage', async () => {
      const characters: Character[] = [
        { ...mockCharacter, id: 'char-1', createdAt: new Date(), updatedAt: new Date() }
      ];

      mockStorage.getCharactersByUser.mockResolvedValue(characters);

      const result = await dbService.getCharactersByUser('user-1');

      expect(mockStorage.getCharactersByUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(characters);
    });

    it('should delegate getCharacterWithDetails to storage', async () => {
      const characterWithDetails: Character = {
        ...mockCharacter,
        id: 'char-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        memories: [],
        relationships: []
      };

      mockStorage.getCharacter.mockResolvedValue(characterWithDetails);
      mockStorage.getMemoriesByCharacter.mockResolvedValue([]);
      mockStorage.getRelationshipsByCharacter.mockResolvedValue([]);

      const result = await dbService.getCharacterWithDetails('char-1');

      expect(result).toBeDefined();
      expect(result!.id).toBe('char-1');
      expect(result!.memories).toEqual([]);
      expect(result!.relationships).toEqual([]);
    });
  });

  describe('User Operations', () => {
    it('should delegate createUser to storage', async () => {
      const expectedUser: User = {
        ...mockUser,
        id: 'user-1',
        createdAt: new Date(),
        lastLogin: new Date()
      };

      mockStorage.createUser.mockResolvedValue(expectedUser);

      const result = await dbService.createUser(mockUser);

      expect(mockStorage.createUser).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(expectedUser);
    });

    it('should delegate getUser to storage', async () => {
      const expectedUser: User = {
        ...mockUser,
        id: 'user-1',
        createdAt: new Date(),
        lastLogin: new Date()
      };

      mockStorage.getUser.mockResolvedValue(expectedUser);

      const result = await dbService.getUser('user-1');

      expect(mockStorage.getUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(expectedUser);
    });

    it('should delegate getUserByEmail to storage', async () => {
      const expectedUser: User = {
        ...mockUser,
        id: 'user-1',
        createdAt: new Date(),
        lastLogin: new Date()
      };

      mockStorage.getUserByEmail.mockResolvedValue(expectedUser);

      const result = await dbService.getUserByEmail('test@example.com');

      expect(mockStorage.getUserByEmail).toHaveBeenCalledWith('test@example.com');
      expect(result).toEqual(expectedUser);
    });

    it('should delegate updateUser to storage', async () => {
      const updates = { username: 'updateduser' };
      const updatedUser: User = {
        ...mockUser,
        id: 'user-1',
        username: 'updateduser',
        createdAt: new Date(),
        lastLogin: new Date()
      };

      mockStorage.updateUser.mockResolvedValue(updatedUser);

      const result = await dbService.updateUser('user-1', updates);

      expect(mockStorage.updateUser).toHaveBeenCalledWith('user-1', updates);
      expect(result).toEqual(updatedUser);
    });
  });

  describe('Memory Operations', () => {
    const mockMemory: Omit<Memory, 'id'> = {
      type: 'experience',
      content: 'Had a great conversation',
      emotionalImpact: 0.8,
      importance: 0.7,
      timestamp: new Date(),
      tags: ['conversation'],
      relatedMemories: []
    };

    it('should delegate createMemory to storage', async () => {
      const expectedMemory: Memory = {
        ...mockMemory,
        id: 'mem-1'
      };

      mockStorage.createMemory.mockResolvedValue(expectedMemory);

      const result = await dbService.createMemory(mockMemory);

      expect(mockStorage.createMemory).toHaveBeenCalledWith(mockMemory);
      expect(result).toEqual(expectedMemory);
    });

    it('should delegate getMemoriesByCharacter to storage', async () => {
      const memories: Memory[] = [
        { ...mockMemory, id: 'mem-1' }
      ];

      mockStorage.getMemoriesByCharacter.mockResolvedValue(memories);

      const result = await dbService.getMemoriesByCharacter('char-1');

      expect(mockStorage.getMemoriesByCharacter).toHaveBeenCalledWith('char-1');
      expect(result).toEqual(memories);
    });

    it('should delegate getMemory to storage', async () => {
      const expectedMemory: Memory = {
        ...mockMemory,
        id: 'mem-1'
      };

      mockStorage.getMemory.mockResolvedValue(expectedMemory);

      const result = await dbService.getMemory('mem-1');

      expect(mockStorage.getMemory).toHaveBeenCalledWith('mem-1');
      expect(result).toEqual(expectedMemory);
    });

    it('should delegate updateMemory to storage', async () => {
      const updates = { importance: 0.9 };
      const updatedMemory: Memory = {
        ...mockMemory,
        id: 'mem-1',
        importance: 0.9
      };

      mockStorage.updateMemory.mockResolvedValue(updatedMemory);

      const result = await dbService.updateMemory('mem-1', updates);

      expect(mockStorage.updateMemory).toHaveBeenCalledWith('mem-1', updates);
      expect(result).toEqual(updatedMemory);
    });

    it('should delegate deleteMemory to storage', async () => {
      mockStorage.deleteMemory.mockResolvedValue(true);

      const result = await dbService.deleteMemory('mem-1');

      expect(mockStorage.deleteMemory).toHaveBeenCalledWith('mem-1');
      expect(result).toBe(true);
    });
  });



  describe('Chat Operations', () => {
    const mockMessage: Omit<ChatMessage, 'id'> = {
      conversationId: 'conv-1',
      characterId: 'char-1',
      userId: 'user-1',
      content: 'Hello!',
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

    it('should delegate createChatMessage to storage', async () => {
      const expectedMessage: ChatMessage = {
        ...mockMessage,
        id: 'msg-1'
      };

      mockStorage.createChatMessage.mockResolvedValue(expectedMessage);

      const result = await dbService.createChatMessage(mockMessage);

      expect(mockStorage.createChatMessage).toHaveBeenCalledWith(mockMessage);
      expect(result).toEqual(expectedMessage);
    });

    it('should delegate getChatMessages to storage', async () => {
      const messages: ChatMessage[] = [
        { ...mockMessage, id: 'msg-1' }
      ];

      mockStorage.getChatMessages.mockResolvedValue(messages);

      const result = await dbService.getChatMessages('char-1');

      expect(mockStorage.getChatMessages).toHaveBeenCalledWith('char-1', undefined);
      expect(result).toEqual(messages);
    });

    it('should delegate getChatMessagesByConversation to storage', async () => {
      const messages: ChatMessage[] = [
        { ...mockMessage, id: 'msg-1' }
      ];

      mockStorage.getChatMessagesByConversation.mockResolvedValue(messages);

      const result = await dbService.getChatMessagesByConversation('conv-1');

      expect(mockStorage.getChatMessagesByConversation).toHaveBeenCalledWith('conv-1', 50, 0);
      expect(result).toEqual(messages);
    });
  });

  describe('Conversation Operations', () => {
    const mockConversation: Omit<Conversation, 'id'> = {
      characterId: 'char-1',
      userId: 'user-1',
      title: 'Test Conversation',
      startedAt: new Date(),
      lastMessageAt: new Date(),
      messageCount: 0,
      status: 'active',
      tags: [],
      summary: 'A test conversation',
      participants: [
        { userId: 'user-1', role: 'owner', joinedAt: new Date(), lastSeenAt: new Date() }
      ],
      metadata: {
        totalTokens: 0,
        averageResponseTime: 0,
        dominantTopics: [],
        emotionalArc: [],
        memoryReferences: [],
        relationshipChanges: []
      }
    };

    it('should delegate createConversation to storage', async () => {
      const expectedConversation: Conversation = {
        ...mockConversation,
        id: 'conv-1'
      };

      mockStorage.createConversation.mockResolvedValue(expectedConversation);

      const result = await dbService.createConversation(mockConversation);

      expect(mockStorage.createConversation).toHaveBeenCalledWith(mockConversation);
      expect(result).toEqual(expectedConversation);
    });

    it('should delegate getConversation to storage', async () => {
      const expectedConversation: Conversation = {
        ...mockConversation,
        id: 'conv-1'
      };

      mockStorage.getConversation.mockResolvedValue(expectedConversation);

      const result = await dbService.getConversation('conv-1');

      expect(mockStorage.getConversation).toHaveBeenCalledWith('conv-1');
      expect(result).toEqual(expectedConversation);
    });

    it('should delegate getConversationsByUser to storage', async () => {
      const conversations: Conversation[] = [
        { ...mockConversation, id: 'conv-1' }
      ];

      mockStorage.getConversationsByUser.mockResolvedValue(conversations);

      const result = await dbService.getConversationsByUser('user-1');

      expect(mockStorage.getConversationsByUser).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(conversations);
    });

    it('should delegate updateConversation to storage', async () => {
      const updates = { title: 'Updated Title' };
      const updatedConversation: Conversation = {
        ...mockConversation,
        id: 'conv-1',
        title: 'Updated Title'
      };

      mockStorage.updateConversation.mockResolvedValue(updatedConversation);

      const result = await dbService.updateConversation('conv-1', updates);

      expect(mockStorage.updateConversation).toHaveBeenCalledWith('conv-1', updates);
      expect(result).toEqual(updatedConversation);
    });


  });

  describe('High-level Operations', () => {
    it('should provide user dashboard with all related data', async () => {
      const mockDashboard = {
        user: { id: 'user-1', email: 'test@example.com', username: 'testuser', password: 'hash', createdAt: new Date(), lastLogin: new Date() },
        characters: [{ ...mockCharacter, id: 'char-1', createdAt: new Date(), updatedAt: new Date() }],
        recentActivity: []
      };

      mockStorage.getUser.mockResolvedValue(mockDashboard.user);
      mockStorage.getCharactersByUser.mockResolvedValue(mockDashboard.characters);
      mockStorage.getChatMessages.mockResolvedValue([]);

      const result = await dbService.getUserDashboard('user-1');

      expect(result).toBeDefined();
      expect(result.user).toEqual(mockDashboard.user);
      expect(result.characters).toEqual(mockDashboard.characters);
      expect(result.recentActivity).toEqual([]);
    });

    it('should get character memories with context', async () => {
      const memories: Memory[] = [
        { id: 'mem-1', type: 'experience', content: 'Test memory', emotionalImpact: 0.8, importance: 0.7, timestamp: new Date(), tags: [], relatedMemories: [] }
      ];

      mockStorage.getMemoriesByCharacter.mockResolvedValue(memories);

      const result = await dbService.getCharacterMemoriesWithContext('char-1');

      expect(result).toBeDefined();
      expect(result.memories).toEqual(memories);
      expect(result.contextMemories).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should propagate errors from storage layer', async () => {
      const error = new Error('Storage error');
      mockStorage.getCharacter.mockRejectedValue(error);

      await expect(dbService.getCharacter('char-1')).rejects.toThrow('Storage error');
    });

    it('should handle null returns from storage', async () => {
      mockStorage.getCharacter.mockResolvedValue(null);

      const result = await dbService.getCharacter('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('Auth Token Operations', () => {
    const mockAuthToken: Omit<AuthToken, 'id'> = {
      userId: 'user-1',
      token: 'jwt-token-123',
      expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
      createdAt: new Date()
    };

    it('should delegate createAuthToken to storage', async () => {
      const expectedToken: AuthToken = {
        ...mockAuthToken,
        id: 'token-1'
      };

      mockStorage.createAuthToken.mockResolvedValue(expectedToken);

      const result = await dbService.createAuthToken(mockAuthToken);

      expect(mockStorage.createAuthToken).toHaveBeenCalledWith(mockAuthToken);
      expect(result).toEqual(expectedToken);
    });

    it('should delegate getAuthToken to storage', async () => {
      const expectedToken: AuthToken = {
        ...mockAuthToken,
        id: 'token-1'
      };

      mockStorage.getAuthToken.mockResolvedValue(expectedToken);

      const result = await dbService.getAuthToken('jwt-token-123');

      expect(mockStorage.getAuthToken).toHaveBeenCalledWith('jwt-token-123');
      expect(result).toEqual(expectedToken);
    });

    it('should delegate deleteAuthToken to storage', async () => {
      mockStorage.deleteAuthToken.mockResolvedValue(true);

      const result = await dbService.deleteAuthToken('jwt-token-123');

      expect(mockStorage.deleteAuthToken).toHaveBeenCalledWith('jwt-token-123');
      expect(result).toBe(true);
    });
  });

  describe('Life Event Operations', () => {
    const mockLifeEvent: Omit<LifeEvent, 'id'> = {
      characterId: 'char-1',
      type: 'health_change',
      description: 'Started working as a software engineer',
      impact: { career: 'positive', stress: 'moderate' },
      timestamp: new Date(),
      importance: 0.8,
      relatedMemories: []
    };

    it('should delegate createLifeEvent to storage', async () => {
      const expectedEvent: LifeEvent = {
        ...mockLifeEvent,
        id: 'event-1'
      };

      mockStorage.createLifeEvent.mockResolvedValue(expectedEvent);

      const result = await dbService.createLifeEvent(mockLifeEvent);

      expect(mockStorage.createLifeEvent).toHaveBeenCalledWith(mockLifeEvent);
      expect(result).toEqual(expectedEvent);
    });

    it('should delegate getLifeEventsByCharacter to storage', async () => {
      const events: LifeEvent[] = [
        { ...mockLifeEvent, id: 'event-1' }
      ];

      mockStorage.getLifeEventsByCharacter.mockResolvedValue(events);

      const result = await dbService.getLifeEventsByCharacter('char-1');

      expect(mockStorage.getLifeEventsByCharacter).toHaveBeenCalledWith('char-1', undefined);
      expect(result).toEqual(events);
    });

    it('should delegate updateLifeEvent to storage', async () => {
      const updates = { importance: 0.9 };
      const updatedEvent: LifeEvent = {
        ...mockLifeEvent,
        id: 'event-1',
        importance: 0.9
      };

      mockStorage.updateLifeEvent.mockResolvedValue(updatedEvent);

      const result = await dbService.updateLifeEvent('event-1', updates);

      expect(mockStorage.updateLifeEvent).toHaveBeenCalledWith('event-1', updates);
      expect(result).toEqual(updatedEvent);
    });

    it('should delegate deleteLifeEvent to storage', async () => {
      mockStorage.deleteLifeEvent.mockResolvedValue(true);

      const result = await dbService.deleteLifeEvent('event-1');

      expect(mockStorage.deleteLifeEvent).toHaveBeenCalledWith('event-1');
      expect(result).toBe(true);
    });
  });

  describe('Autonomous Action Operations', () => {
    const mockAutonomousAction: Omit<AutonomousAction, 'id'> = {
      characterId: 'char-1',
      userId: 'user-1',
      type: 'message',
      content: 'Send a message to a friend',
      priority: 0.7,
      context: {
        emotionalState: 'happy',
        timeOfDay: 'evening',
        socialContext: 'available'
      },
      timestamp: new Date(),
      executed: false
    };

    it('should delegate createAutonomousAction to storage', async () => {
      const expectedAction: AutonomousAction = {
        ...mockAutonomousAction,
        id: 'action-1'
      };

      mockStorage.createAutonomousAction.mockResolvedValue(expectedAction);

      const result = await dbService.createAutonomousAction(mockAutonomousAction);

      expect(mockStorage.createAutonomousAction).toHaveBeenCalledWith(mockAutonomousAction);
      expect(result).toEqual(expectedAction);
    });

    it('should delegate getPendingAutonomousActions to storage', async () => {
      const actions: AutonomousAction[] = [
        { ...mockAutonomousAction, id: 'action-1' }
      ];

      mockStorage.getPendingAutonomousActions.mockResolvedValue(actions);

      const result = await dbService.getPendingAutonomousActions('char-1');

      expect(mockStorage.getPendingAutonomousActions).toHaveBeenCalledWith('char-1');
      expect(result).toEqual(actions);
    });

    it('should delegate getAutonomousActionsByCharacter to storage', async () => {
      const actions: AutonomousAction[] = [
        { ...mockAutonomousAction, id: 'action-1' }
      ];

      mockStorage.getAutonomousActionsByCharacter.mockResolvedValue(actions);

      const result = await dbService.getAutonomousActionsByCharacter('char-1');

      expect(mockStorage.getAutonomousActionsByCharacter).toHaveBeenCalledWith('char-1', undefined);
      expect(result).toEqual(actions);
    });

    it('should delegate markAutonomousActionExecuted to storage', async () => {
      const resultData = { success: true, message: 'Action executed' };
      mockStorage.markAutonomousActionExecuted.mockResolvedValue(true);

      const result = await dbService.markAutonomousActionExecuted('action-1', resultData);

      expect(mockStorage.markAutonomousActionExecuted).toHaveBeenCalledWith('action-1', resultData);
      expect(result).toBe(true);
    });
  });



  describe('Unimplemented Methods', () => {


    it('should throw error for updateChatMessage', async () => {
      await expect(dbService.updateChatMessage('msg-1', { content: 'Updated' })).rejects.toThrow('updateChatMessage not implemented');
    });

    it('should throw error for deleteChatMessage', async () => {
      await expect(dbService.deleteChatMessage('msg-1')).rejects.toThrow('deleteChatMessage not implemented');
    });
  });

  describe('Statistics and Utilities', () => {
    it('should delegate getStats to storage', () => {
      const mockStats = {
        users: 5,
        characters: 10,
        memories: 50,
        relationships: 20,
        chatMessages: 200,
        authTokens: 5,
        conversations: 15,
        lifeEvents: 30,
        simulationStates: 10,
        autonomousActions: 25
      };

      mockStorage.getStats.mockReturnValue(mockStats);

      const result = dbService.getStats();

      expect(result).toEqual(mockStats);
    });

    it('should delegate initialize to storage', async () => {
      mockStorage.seedSampleData.mockResolvedValue(undefined);

      await dbService.initialize();

      expect(mockStorage.seedSampleData).toHaveBeenCalled();
    });
  });
});