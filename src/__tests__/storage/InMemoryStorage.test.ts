import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { Character, User, Memory, Relationship, ChatMessage, AuthToken, Conversation, LifeEvent, SimulationStatus, AutonomousAction } from '../../types';

describe('InMemoryStorage', () => {
  let storage: InMemoryStorage;

  beforeEach(() => {
    storage = new InMemoryStorage();
  });

  afterEach(async () => {
    await storage.clearAll();
  });

  describe('Character Operations', () => {
    const mockCharacter: Omit<Character, 'id' | 'createdAt' | 'updatedAt'> = {
      userId: 'user-1',
      name: 'Test Character',
      age: 25,
      gender: 'female',
      personality: {
        traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
        values: ['creativity', 'honesty'],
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
        health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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

    it('should create a character successfully', async () => {
      const character = await storage.createCharacter(mockCharacter);

      expect(character).toBeDefined();
      expect(character.id).toBeDefined();
      expect(character.name).toBe(mockCharacter.name);
      expect(character.userId).toBe(mockCharacter.userId);
      expect(character.createdAt).toBeInstanceOf(Date);
      expect(character.updatedAt).toBeInstanceOf(Date);
    });

    it('should get a character by id', async () => {
      const created = await storage.createCharacter(mockCharacter);
      const retrieved = await storage.getCharacter(created.id);

      expect(retrieved).toEqual(created);
    });

    it('should return null for non-existent character', async () => {
      const result = await storage.getCharacter('non-existent');
      expect(result).toBeNull();
    });

    it('should get characters by user', async () => {
      const char1 = await storage.createCharacter(mockCharacter);
      const char2 = await storage.createCharacter({ ...mockCharacter, name: 'Character 2' });

      const characters = await storage.getCharactersByUser('user-1');
      expect(characters).toHaveLength(2);
      expect(characters.map(c => c.id)).toEqual([char1.id, char2.id]);
    });

    it('should update a character', async () => {
      const created = await storage.createCharacter(mockCharacter);
      const updates = { name: 'Updated Name', age: 26 };

      const updated = await storage.updateCharacter(created.id, updates);

      expect(updated).toBeDefined();
      expect(updated!.name).toBe('Updated Name');
      expect(updated!.age).toBe(26);
      expect(updated!.updatedAt.getTime()).toBeGreaterThan(created.updatedAt.getTime());
    });

    it('should return null when updating non-existent character', async () => {
      const result = await storage.updateCharacter('non-existent', { name: 'Test' });
      expect(result).toBeNull();
    });

    it('should delete a character', async () => {
      const created = await storage.createCharacter(mockCharacter);
      const deleted = await storage.deleteCharacter(created.id);

      expect(deleted).toBe(true);
      const retrieved = await storage.getCharacter(created.id);
      expect(retrieved).toBeNull();
    });

    it('should return false when deleting non-existent character', async () => {
      const result = await storage.deleteCharacter('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('User Operations', () => {
    const mockUser: Omit<User, 'id' | 'createdAt' | 'lastLogin'> = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'hashedpassword123'
    };

    it('should create a user successfully', async () => {
      const user = await storage.createUser(mockUser);

      expect(user).toBeDefined();
      expect(user.id).toBeDefined();
      expect(user.email).toBe(mockUser.email);
      expect(user.username).toBe(mockUser.username);
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.lastLogin).toBeInstanceOf(Date);
    });

    it('should get a user by id', async () => {
      const created = await storage.createUser(mockUser);
      const retrieved = await storage.getUser(created.id);

      expect(retrieved).toEqual(created);
    });

    it('should get user by email', async () => {
      const created = await storage.createUser(mockUser);
      const retrieved = await storage.getUserByEmail(mockUser.email);

      expect(retrieved).toEqual(created);
    });

    it('should return null for non-existent user', async () => {
      const result = await storage.getUser('non-existent');
      expect(result).toBeNull();
    });

    it('should update a user', async () => {
      const created = await storage.createUser(mockUser);
      const updates = { username: 'updateduser' };

      const updated = await storage.updateUser(created.id, updates);

      expect(updated).toBeDefined();
      expect(updated!.username).toBe('updateduser');
    });
  });

  describe('Memory Operations', () => {
    let characterId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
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
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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
      });
      characterId = character.id;
    });

    const createMockMemory = (content = 'Had a great conversation about art'): Omit<Memory, 'id'> => ({
      type: 'experience',
      content,
      emotionalImpact: 0.8,
      importance: 0.7,
      timestamp: new Date(),
      tags: [characterId, 'art', 'conversation'],
      relatedMemories: []
    });

    it('should create a memory successfully', async () => {
      const mockMemory = createMockMemory();
      const memory = await storage.createMemory(mockMemory);

      expect(memory).toBeDefined();
      expect(memory.id).toBeDefined();
      expect(memory.content).toBe(mockMemory.content);
      expect(memory.tags).toEqual(mockMemory.tags);
    });

    it('should get memories by character', async () => {
      const mockMemory = createMockMemory();
      const memory1 = await storage.createMemory(mockMemory);

      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 1));

      const memory2 = await storage.createMemory({ ...mockMemory, content: 'Another memory' });

      const memories = await storage.getMemoriesByCharacter(characterId);
      expect(memories).toHaveLength(2);
      expect(memories[0].content).toBe('Another memory'); // Most recent first
      expect(memories[1].content).toBe(mockMemory.content);
    });

    it('should get a specific memory', async () => {
      const mockMemory = createMockMemory();
      const created = await storage.createMemory(mockMemory);
      const retrieved = await storage.getMemory(created.id);

      expect(retrieved).toEqual(created);
    });

    it('should update a memory', async () => {
      const mockMemory = createMockMemory();
      const created = await storage.createMemory(mockMemory);
      const updates = { importance: 0.9, content: 'Updated content' };

      const updated = await storage.updateMemory(created.id, updates);

      expect(updated).toBeDefined();
      expect(updated!.importance).toBe(0.9);
      expect(updated!.content).toBe('Updated content');
    });

    it('should delete a memory', async () => {
      const mockMemory = createMockMemory();
      const created = await storage.createMemory(mockMemory);
      const deleted = await storage.deleteMemory(created.id);

      expect(deleted).toBe(true);
      const retrieved = await storage.getMemory(created.id);
      expect(retrieved).toBeNull();
    });

    it('should handle memory aging operations', async () => {
      const mockMemory = createMockMemory();
      const oldMemory = await storage.createMemory({
        ...mockMemory,
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        lastAccessed: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), // 8 days ago
        importance: 0.05 // Low importance to trigger archiving
      });

      const needingAging = await storage.getMemoriesNeedingAging(characterId, 7);
      expect(needingAging).toHaveLength(1);
      expect(needingAging[0].id).toBe(oldMemory.id);

      const archived = await storage.archiveOldMemories(characterId, 5);
      expect(archived).toBe(1);
    });
  });

  describe('Relationship Operations', () => {
    let characterId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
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
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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
      });
      characterId = character.id;
    });

    const createMockRelationship = (): Omit<Relationship, 'id'> => ({
      characterId,
      type: 'friend',
      strength: 0.8,
      trust: 0.9,
      lastInteraction: new Date(),
      history: [{
        id: 'event-1',
        type: 'positive',
        description: 'First meeting was positive',
        impact: 0.5,
        timestamp: new Date()
      }]
    });

    it('should create a relationship successfully', async () => {
      const mockRelationship = createMockRelationship();
      const relationship = await storage.createRelationship(mockRelationship);

      expect(relationship).toBeDefined();
      expect(relationship.id).toBeDefined();
      expect(relationship.type).toBe(mockRelationship.type);
      expect(relationship.strength).toBe(mockRelationship.strength);
    });

    it('should get relationships by character', async () => {
      const mockRelationship = createMockRelationship();
      const rel1 = await storage.createRelationship(mockRelationship);
      const rel2 = await storage.createRelationship({ ...mockRelationship, type: 'professional' });

      const relationships = await storage.getRelationshipsByCharacter(characterId);
      expect(relationships).toHaveLength(2);
      expect(relationships.map(r => r.id)).toEqual([rel1.id, rel2.id]);
    });

    it('should update a relationship', async () => {
      const mockRelationship = createMockRelationship();
      const created = await storage.createRelationship(mockRelationship);
      const updates = { strength: 0.9, trust: 0.95 };

      const updated = await storage.updateRelationship(created.id, updates);

      expect(updated).toBeDefined();
      expect(updated!.strength).toBe(0.9);
      expect(updated!.trust).toBe(0.95);
    });
  });

  describe('Chat Operations', () => {
    let characterId: string;
    let conversationId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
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
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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
      });
      characterId = character.id;

      const conversation = await storage.createConversation({
        characterId,
        userId: 'user-1',
        title: 'Test Conversation',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        summary: '',
        participants: [
          { userId: 'user-1', role: 'owner', joinedAt: new Date(), lastSeenAt: new Date() },
          { userId: characterId, role: 'participant', joinedAt: new Date(), lastSeenAt: new Date() }
        ],
        metadata: {
          totalTokens: 0,
          averageResponseTime: 0,
          dominantTopics: [],
          emotionalArc: [],
          memoryReferences: [],
          relationshipChanges: []
        }
      });
      conversationId = conversation.id;
    });

    const createMockMessage = (content = 'Hello, how are you?'): Omit<ChatMessage, 'id'> => ({
      conversationId,
      characterId,
      userId: 'user-1',
      content,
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
    });

    it('should create a chat message successfully', async () => {
      const mockMessage = createMockMessage();
      const message = await storage.createChatMessage(mockMessage);

      expect(message).toBeDefined();
      expect(message.id).toBeDefined();
      expect(message.content).toBe(mockMessage.content);
      expect(message.sender).toBe(mockMessage.sender);
    });

    it('should get chat messages by character', async () => {
      const mockMessage = createMockMessage();
      const msg1 = await storage.createChatMessage(mockMessage);
      const msg2 = await storage.createChatMessage({ ...mockMessage, content: 'How about you?' });

      const messages = await storage.getChatMessages(characterId);
      expect(messages).toHaveLength(2);
      expect(messages[0].content).toBe('How about you?'); // Most recent first
      expect(messages[1].content).toBe(mockMessage.content);
    });

    it('should get chat messages by conversation', async () => {
      const mockMessage = createMockMessage();
      const msg1 = await storage.createChatMessage(mockMessage);
      const msg2 = await storage.createChatMessage({ ...mockMessage, content: 'How about you?' });

      const messages = await storage.getChatMessagesByConversation(conversationId);
      expect(messages).toHaveLength(2);
      expect(messages[0].content).toBe(mockMessage.content); // Chronological order
      expect(messages[1].content).toBe('How about you?');
    });

    it('should respect message limits', async () => {
      const mockMessage = createMockMessage();
      await storage.createChatMessage(mockMessage);
      await storage.createChatMessage({ ...mockMessage, content: 'Message 2' });
      await storage.createChatMessage({ ...mockMessage, content: 'Message 3' });

      const messages = await storage.getChatMessages(characterId, 2);
      expect(messages).toHaveLength(2);
    });
  });

  describe('Conversation Operations', () => {
    const createTestCharacter = async (): Promise<string> => {
      const character = await storage.createCharacter({
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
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
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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
      });
      return character.id;
    };

    let conversationCounter = 0;
    const createMockConversation = (characterId: string): Omit<Conversation, 'id'> => {
      conversationCounter++;
      return {
        characterId,
        userId: 'user-1',
        title: 'Test Conversation',
        startedAt: new Date(),
        lastMessageAt: new Date(Date.now() + conversationCounter),
      messageCount: 0,
      status: 'active',
      tags: ['test'],
      summary: 'A test conversation',
      participants: [
        { userId: 'user-1', role: 'owner', joinedAt: new Date(), lastSeenAt: new Date() },
        { userId: characterId, role: 'participant', joinedAt: new Date(), lastSeenAt: new Date() }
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
   };

    it('should create a conversation successfully', async () => {
      const characterId = await createTestCharacter();
      const mockConversation = createMockConversation(characterId);
      const conversation = await storage.createConversation(mockConversation);

      expect(conversation).toBeDefined();
      expect(conversation.id).toBeDefined();
      expect(conversation.title).toBe(mockConversation.title);
      expect(conversation.status).toBe(mockConversation.status);
    });

    it('should get a conversation by id', async () => {
      const characterId = await createTestCharacter();
      const mockConversation = createMockConversation(characterId);
      const created = await storage.createConversation(mockConversation);
      const retrieved = await storage.getConversation(created.id);

      expect(retrieved).toEqual(created);
    });

     it('should get conversations by user', async () => {
       const characterId = await createTestCharacter();
       const conv1 = await storage.createConversation(createMockConversation(characterId));
       const conv2 = await storage.createConversation({ ...createMockConversation(characterId), title: 'Conversation 2' });

       const conversations = await storage.getConversationsByUser('user-1');
       expect(conversations).toHaveLength(2);
       expect(conversations[0].title).toBe('Conversation 2'); // Most recent first
     });

    it('should update a conversation', async () => {
      const characterId = await createTestCharacter();
      const mockConversation = createMockConversation(characterId);
      const created = await storage.createConversation(mockConversation);
      const updates = { title: 'Updated Title', status: 'archived' as const };

      const updated = await storage.updateConversation(created.id, updates);

      expect(updated).toBeDefined();
      expect(updated!.title).toBe('Updated Title');
      expect(updated!.status).toBe('archived');
    });

    it('should delete a conversation', async () => {
      const characterId = await createTestCharacter();
      const mockConversation = createMockConversation(characterId);
      const created = await storage.createConversation(mockConversation);
      const deleted = await storage.deleteConversation(created.id);

      expect(deleted).toBe(true);
      const retrieved = await storage.getConversation(created.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('Auth Token Operations', () => {
    const mockToken: Omit<AuthToken, 'id'> = {
      userId: 'user-1',
      token: 'jwt-token-123',
      expiresAt: new Date(Date.now() + 3600000), // 1 hour from now
      createdAt: new Date()
    };

    it('should create an auth token successfully', async () => {
      const token = await storage.createAuthToken(mockToken);

      expect(token).toBeDefined();
      expect(token.id).toBeDefined();
      expect(token.token).toBe(mockToken.token);
      expect(token.userId).toBe(mockToken.userId);
    });

    it('should get auth token by token string', async () => {
      const created = await storage.createAuthToken(mockToken);
      const retrieved = await storage.getAuthToken(mockToken.token);

      expect(retrieved).toEqual(created);
    });

    it('should return null for non-existent token', async () => {
      const result = await storage.getAuthToken('non-existent');
      expect(result).toBeNull();
    });

    it('should delete an auth token', async () => {
      const created = await storage.createAuthToken(mockToken);
      const deleted = await storage.deleteAuthToken(mockToken.token);

      expect(deleted).toBe(true);
      const retrieved = await storage.getAuthToken(mockToken.token);
      expect(retrieved).toBeNull();
    });
  });

  describe('Life Simulation Operations', () => {
    let characterId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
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
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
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
      });
      characterId = character.id;
    });

    describe('Life Events', () => {
      const createMockLifeEvent = (description = 'Met someone interesting at a coffee shop'): Omit<LifeEvent, 'id'> => ({
        characterId,
        type: 'emotional_event',
        description,
        impact: 'positive' as const,
        timestamp: new Date(),
        importance: 0.6,
        relatedMemories: []
      });

      it('should create a life event successfully', async () => {
        const mockLifeEvent = createMockLifeEvent();
        const event = await storage.createLifeEvent(mockLifeEvent);

        expect(event).toBeDefined();
        expect(event.id).toBeDefined();
        expect(event.type).toBe(mockLifeEvent.type);
        expect(event.description).toBe(mockLifeEvent.description);
        expect(event.timestamp).toBeInstanceOf(Date);
      });

      it('should get life events by character', async () => {
        const mockLifeEvent = createMockLifeEvent();
        const event1 = await storage.createLifeEvent(mockLifeEvent);
        const event2 = await storage.createLifeEvent({ ...mockLifeEvent, description: 'Another event' });

        const events = await storage.getLifeEventsByCharacter(characterId);
        expect(events).toHaveLength(2);
        expect(events[0].description).toBe('Another event'); // Most recent first
      });

      it('should update a life event', async () => {
        const mockLifeEvent = createMockLifeEvent();
        const created = await storage.createLifeEvent(mockLifeEvent);
        const updates = { importance: 0.8, impact: 'significant' as const };

        const updated = await storage.updateLifeEvent(created.id, updates);

        expect(updated).toBeDefined();
        expect(updated!.importance).toBe(0.8);
        expect(updated!.impact).toBe('significant');
      });

      it('should delete a life event', async () => {
        const mockLifeEvent = createMockLifeEvent();
        const created = await storage.createLifeEvent(mockLifeEvent);
        const deleted = await storage.deleteLifeEvent(created.id);

        expect(deleted).toBe(true);
      });
    });

    describe('Simulation State', () => {
      it('should create simulation state successfully', async () => {
        const mockSimulationState: SimulationStatus = {
          characterId,
          lastSimulation: new Date(),
          simulationAge: 5,
          pendingEventsCount: 2,
          nextSimulationDue: new Date(Date.now() + 3600000),
          healthStatus: { overall: 85, conditions: [], fitness: 80, energy: 75 },
          relationshipSummary: 'Stable relationships'
        };
        
        const state = await storage.createSimulationState(mockSimulationState);

        expect(state).toEqual(mockSimulationState);
      });

      it('should get simulation state by character', async () => {
        const mockSimulationState: SimulationStatus = {
          characterId,
          lastSimulation: new Date(),
          simulationAge: 5,
          pendingEventsCount: 2,
          nextSimulationDue: new Date(Date.now() + 3600000),
          healthStatus: { overall: 85, conditions: [], fitness: 80, energy: 75 },
          relationshipSummary: 'Stable relationships'
        };
        
        await storage.createSimulationState(mockSimulationState);
        const retrieved = await storage.getSimulationState(characterId);

        expect(retrieved).toEqual(mockSimulationState);
      });

      it('should return null for non-existent simulation state', async () => {
        const result = await storage.getSimulationState('non-existent');
        expect(result).toBeNull();
      });

      it('should update simulation state', async () => {
        const mockSimulationState: SimulationStatus = {
          characterId,
          lastSimulation: new Date(),
          simulationAge: 5,
          pendingEventsCount: 2,
          nextSimulationDue: new Date(Date.now() + 3600000),
          healthStatus: { overall: 85, conditions: [], fitness: 80, energy: 75 },
          relationshipSummary: 'Stable relationships'
        };
        
        await storage.createSimulationState(mockSimulationState);
        const updates = { simulationAge: 6, pendingEventsCount: 1 };

        const updated = await storage.updateSimulationState(characterId, updates);

        expect(updated).toBeDefined();
        expect(updated!.simulationAge).toBe(6);
        expect(updated!.pendingEventsCount).toBe(1);
      });
    });

    describe('Autonomous Actions', () => {
      it('should create an autonomous action successfully', async () => {
        const mockAction: Omit<AutonomousAction, 'id'> = {
          characterId,
          userId: 'user-1',
          type: 'message',
          content: 'Send a message to a friend',
          priority: 0.7,
          context: { reason: 'maintain relationship' },
          timestamp: new Date(),
          executed: false
        };
        
        const action = await storage.createAutonomousAction(mockAction);

        expect(action).toBeDefined();
        expect(action.id).toBeDefined();
        expect(action.type).toBe(mockAction.type);
        expect(action.content).toBe(mockAction.content);
        expect(action.timestamp).toBeInstanceOf(Date);
      });

      it('should get autonomous actions by character', async () => {
        const mockAction: Omit<AutonomousAction, 'id'> = {
          characterId,
          userId: 'user-1',
          type: 'message',
          content: 'Send a message to a friend',
          priority: 0.7,
          context: { reason: 'maintain relationship' },
          timestamp: new Date(),
          executed: false
        };
        
        const action1 = await storage.createAutonomousAction(mockAction);
        const action2 = await storage.createAutonomousAction({ ...mockAction, content: 'Another action' });

        const actions = await storage.getAutonomousActionsByCharacter(characterId);
        expect(actions).toHaveLength(2);
        expect(actions[0].content).toBe('Another action'); // Most recent first
      });

      it('should get pending autonomous actions', async () => {
        const mockAction: Omit<AutonomousAction, 'id'> = {
          characterId,
          userId: 'user-1',
          type: 'message',
          content: 'Send a message to a friend',
          priority: 0.7,
          context: { reason: 'maintain relationship' },
          timestamp: new Date(),
          executed: false
        };
        
        await storage.createAutonomousAction(mockAction);
        await storage.createAutonomousAction({ ...mockAction, executed: true });

        const pending = await storage.getPendingAutonomousActions(characterId);
        expect(pending).toHaveLength(1);
        expect(pending[0].executed).toBe(false);
      });

      it('should update an autonomous action', async () => {
        const mockAction: Omit<AutonomousAction, 'id'> = {
          characterId,
          userId: 'user-1',
          type: 'message',
          content: 'Send a message to a friend',
          priority: 0.7,
          context: { reason: 'maintain relationship' },
          timestamp: new Date(),
          executed: false
        };
        
        const created = await storage.createAutonomousAction(mockAction);
        const updates = { executed: true, priority: 0.9 };

        const updated = await storage.updateAutonomousAction(created.id, updates);

        expect(updated).toBeDefined();
        expect(updated!.executed).toBe(true);
        expect(updated!.priority).toBe(0.9);
      });

      it('should mark autonomous action as executed', async () => {
        const mockAction: Omit<AutonomousAction, 'id'> = {
          characterId,
          userId: 'user-1',
          type: 'message',
          content: 'Send a message to a friend',
          priority: 0.7,
          context: { reason: 'maintain relationship' },
          timestamp: new Date(),
          executed: false
        };
        
        const created = await storage.createAutonomousAction(mockAction);
        const result = { success: true, message: 'Action completed' };

        const marked = await storage.markAutonomousActionExecuted(created.id, result);

        expect(marked).toBe(true);

        const retrieved = await storage.getAutonomousActionsByCharacter(characterId, 1);
        expect(retrieved[0].executed).toBe(true);
        expect(retrieved[0].result).toEqual(result);
      });
    });
  });

  describe('Utility Methods', () => {
    it('should seed sample data successfully', async () => {
      await storage.seedSampleData();

      const stats = storage.getStats();
      expect(stats.users).toBeGreaterThan(0);
      expect(stats.characters).toBeGreaterThan(0);
      expect(stats.memories).toBeGreaterThan(0);
    });

    it('should clear all data', async () => {
      // Add some data first
      await storage.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password'
      });

      await storage.seedSampleData();

      let stats = storage.getStats();
      expect(stats.users).toBeGreaterThan(0);

      await storage.clearAll();

      stats = storage.getStats();
      expect(stats.users).toBe(0);
      expect(stats.characters).toBe(0);
      expect(stats.memories).toBe(0);
    });

    it('should return correct stats', async () => {
      await storage.seedSampleData();
      const stats = storage.getStats();

      expect(typeof stats).toBe('object');
      expect(stats).toHaveProperty('users');
      expect(stats).toHaveProperty('characters');
      expect(stats).toHaveProperty('memories');
      expect(stats).toHaveProperty('relationships');
      expect(stats).toHaveProperty('chatMessages');
      expect(stats).toHaveProperty('authTokens');
      expect(stats).toHaveProperty('conversations');
      expect(stats).toHaveProperty('lifeEvents');
      expect(stats).toHaveProperty('simulationStates');
      expect(stats).toHaveProperty('autonomousActions');
    });
  });

  describe('Batch Memory Operations', () => {
    it('should handle batch memory updates with mixed valid/invalid IDs', async () => {
      const mem1 = await storage.createMemory({
        type: 'experience',
        content: 'Memory 1',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['char-1'],
        relatedMemories: []
      });

      const updates = [
        { id: mem1.id, updates: { importance: 0.8 } },
        { id: 'non-existent', updates: { importance: 0.9 } }
      ];

      const results = await storage.updateMemoriesBatch(updates);

      expect(results).toHaveLength(1);
      expect(results[0].importance).toBe(0.8);
    });

    it('should handle empty batch updates', async () => {
      const results = await storage.updateMemoriesBatch([]);
      expect(results).toEqual([]);
    });

    it('should handle memory aging with no memories needing aging', async () => {
      const recentMemory = await storage.createMemory({
        type: 'experience',
        content: 'Recent memory',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(), // Very recent
        tags: ['char-1'],
        relatedMemories: []
      });

      const results = await storage.getMemoriesNeedingAging('char-1', 30); // 30 days threshold
      expect(results).toHaveLength(0);
    });

    it('should handle archiving with no memories to archive', async () => {
      const recentMemory = await storage.createMemory({
        type: 'experience',
        content: 'Recent memory',
        emotionalImpact: 0.5,
        importance: 0.8, // High importance
        timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), // 20 days ago
        tags: ['char-1'],
        relatedMemories: []
      });

      const archivedCount = await storage.archiveOldMemories('char-1', 30); // 30 days threshold
      expect(archivedCount).toBe(0);
    });
  });

  describe('Password Hashing Edge Cases', () => {
    it('should handle empty password gracefully', async () => {
      const result = await storage.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: ''
      });

      expect(result).toBeDefined();
      expect(result.password).toBe(''); // Empty password should not be hashed
    });

    it('should handle very long passwords', async () => {
      const longPassword = 'a'.repeat(1000);
      const result = await storage.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: longPassword
      });

      expect(result).toBeDefined();
      expect(result.password).not.toBe(longPassword); // Should be hashed
      expect(result.password.startsWith('$2b$') || result.password.startsWith('$2a$')).toBe(true);
    });

    it('should handle passwords with special characters', async () => {
      const specialPassword = 'P@ssw0rd!#$%^&*()';
      const result = await storage.createUser({
        email: 'test@example.com',
        username: 'testuser',
        password: specialPassword
      });

      expect(result).toBeDefined();
      expect(result.password).not.toBe(specialPassword); // Should be hashed
    });
  });

  describe('Chat Message Edge Cases', () => {
    let characterId: string;
    let conversationId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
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
      });
      characterId = character.id;

      const conversation = await storage.createConversation({
        characterId,
        userId: 'user-1',
        title: 'Test Conversation',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        summary: '',
        participants: [],
        metadata: {
          totalTokens: 0,
          averageResponseTime: 0,
          dominantTopics: [],
          emotionalArc: [],
          memoryReferences: [],
          relationshipChanges: []
        }
      });
      conversationId = conversation.id;
    });

    it('should handle zero limit for chat messages', async () => {
      await storage.createChatMessage({
        conversationId,
        characterId,
        userId: 'user-1',
        content: 'Test message',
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
          currentSituation: 'test',
          conversationState: {
            topic: 'test',
            depth: 1,
            engagement: 0.5,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'neutral',
            relationshipContext: {
              trust: 0.5,
              familiarity: 0.5,
              rapport: 0.5,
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
          processingTime: 100,
          confidence: 0.8,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        },
        reactions: [],
        threadId: undefined,
        replyToId: undefined
      });

      const messages = await storage.getChatMessages(characterId, 0);
      expect(messages).toHaveLength(0);
    });

    it('should handle negative limit for chat messages', async () => {
      await storage.createChatMessage({
        conversationId,
        characterId,
        userId: 'user-1',
        content: 'Test message',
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
          currentSituation: 'test',
          conversationState: {
            topic: 'test',
            depth: 1,
            engagement: 0.5,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'neutral',
            relationshipContext: {
              trust: 0.5,
              familiarity: 0.5,
              rapport: 0.5,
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
          processingTime: 100,
          confidence: 0.8,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        },
        reactions: [],
        threadId: undefined,
        replyToId: undefined
      });

      const messages = await storage.getChatMessages(characterId, -1);
      expect(messages).toHaveLength(1); // Should return all messages
    });

    it('should handle large offset in conversation messages', async () => {
      await storage.createChatMessage({
        conversationId,
        characterId,
        userId: 'user-1',
        content: 'Test message',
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
          currentSituation: 'test',
          conversationState: {
            topic: 'test',
            depth: 1,
            engagement: 0.5,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'neutral',
            relationshipContext: {
              trust: 0.5,
              familiarity: 0.5,
              rapport: 0.5,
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
          processingTime: 100,
          confidence: 0.8,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        },
        reactions: [],
        threadId: undefined,
        replyToId: undefined
      });

      const messages = await storage.getChatMessagesByConversation(conversationId, 10, 100);
      expect(messages).toHaveLength(0);
    });

    it('should handle empty conversation messages', async () => {
      const messages = await storage.getChatMessagesByConversation('non-existent-conv');
      expect(messages).toEqual([]);
    });

    it('should handle large offset in conversation messages', async () => {
      await storage.createChatMessage({
        conversationId,
        characterId,
        userId: 'user-1',
        content: 'Test message',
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
          currentSituation: 'test',
          conversationState: {
            topic: 'test',
            depth: 1,
            engagement: 0.5,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'neutral',
            relationshipContext: {
              trust: 0.5,
              familiarity: 0.5,
              rapport: 0.5,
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
          processingTime: 100,
          confidence: 0.8,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        },
        reactions: [],
        threadId: undefined,
        replyToId: undefined
      });

      const messages = await storage.getChatMessagesByConversation(conversationId, 10, 100);
      expect(messages).toHaveLength(0);
    });
  });

  describe('Memory Aging Complex Scenarios', () => {
    it('should handle memories with null lastAccessed', async () => {
      const memory = await storage.createMemory({
        type: 'experience',
        content: 'Memory with null lastAccessed',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        tags: ['char-1'],
        relatedMemories: [],
        lastAccessed: undefined // Explicitly null
      });

      const results = await storage.getMemoriesNeedingAging('char-1', 7); // 7 days threshold
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe(memory.id);
    });

    it('should handle memories with very old lastAccessed', async () => {
      const veryOldDate = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // 100 days ago
      const memory = await storage.createMemory({
        type: 'experience',
        content: 'Very old memory',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['char-1'],
        relatedMemories: [],
        lastAccessed: veryOldDate
      });

      const results = await storage.getMemoriesNeedingAging('char-1', 50); // 50 days threshold
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe(memory.id);
    });

    it('should not archive memories with undefined importance', async () => {
      const oldMemory = await storage.createMemory({
        type: 'experience',
        content: 'Old memory',
        emotionalImpact: 0.5,
        importance: undefined as any, // Undefined importance
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        tags: ['char-1'],
        relatedMemories: []
      });

      const archivedCount = await storage.archiveOldMemories('char-1', 5); // 5 days threshold
      expect(archivedCount).toBe(0); // Should not archive due to undefined importance
    });
  });

  describe('Autonomous Actions Priority Sorting', () => {
    let characterId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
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
      });
      characterId = character.id;
    });

    it('should sort pending actions by priority correctly', async () => {
      const lowPriority = await storage.createAutonomousAction({
        characterId,
        userId: 'user-1',
        type: 'message',
        content: 'Low priority action',
        priority: 0.2,
        context: {},
        timestamp: new Date(),
        executed: false
      });

      const mediumPriority = await storage.createAutonomousAction({
        characterId,
        userId: 'user-1',
        type: 'message',
        content: 'Medium priority action',
        priority: 0.5,
        context: {},
        timestamp: new Date(),
        executed: false
      });

      const highPriority = await storage.createAutonomousAction({
        characterId,
        userId: 'user-1',
        type: 'message',
        content: 'High priority action',
        priority: 0.9,
        context: {},
        timestamp: new Date(),
        executed: false
      });

      const pending = await storage.getPendingAutonomousActions(characterId);

      expect(pending).toHaveLength(3);
      expect(pending[0].id).toBe(highPriority.id); // Highest priority first
      expect(pending[1].id).toBe(mediumPriority.id);
      expect(pending[2].id).toBe(lowPriority.id);
    });

    it('should handle equal priority actions', async () => {
      const action1 = await storage.createAutonomousAction({
        characterId,
        userId: 'user-1',
        type: 'message',
        content: 'Action 1',
        priority: 0.5,
        context: {},
        timestamp: new Date(Date.now() - 1000), // Older
        executed: false
      });

      const action2 = await storage.createAutonomousAction({
        characterId,
        userId: 'user-1',
        type: 'message',
        content: 'Action 2',
        priority: 0.5,
        context: {},
        timestamp: new Date(), // Newer
        executed: false
      });

      const pending = await storage.getPendingAutonomousActions(characterId);

      expect(pending).toHaveLength(2);
      expect(pending[0].id).toBe(action2.id); // Same priority, newer first
      expect(pending[1].id).toBe(action1.id);
    });
  });

  describe('Life Events Complex Scenarios', () => {
    let characterId: string;

    beforeEach(async () => {
      const character = await storage.createCharacter({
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
      });
      characterId = character.id;
    });

    it('should handle life events with empty related memories', async () => {
      const event = await storage.createLifeEvent({
        characterId,
        type: 'personality_evolution',
        description: 'Learned a new skill',
        impact: 'positive',
        timestamp: new Date(),
        importance: 0.7,
        relatedMemories: []
      });

      expect(event).toBeDefined();
      expect(event.relatedMemories).toEqual([]);
    });

    it('should handle life events with related memories', async () => {
      const memory = await storage.createMemory({
        type: 'experience',
        content: 'Learning experience',
        emotionalImpact: 0.6,
        importance: 0.5,
        timestamp: new Date(),
        tags: [characterId],
        relatedMemories: []
      });

      const event = await storage.createLifeEvent({
        characterId,
        type: 'personality_evolution',
        description: 'Learned a new skill',
        impact: 'positive',
        timestamp: new Date(),
        importance: 0.7,
        relatedMemories: [memory.id]
      });

      expect(event.relatedMemories).toEqual([memory.id]);
    });

    it('should handle zero limit for life events', async () => {
      await storage.createLifeEvent({
        characterId,
        type: 'personality_evolution',
        description: 'Event 1',
        impact: 'positive',
        timestamp: new Date(),
        importance: 0.7,
        relatedMemories: []
      });

      const events = await storage.getLifeEventsByCharacter(characterId, 0);
      expect(events).toHaveLength(0);
    });
  });

  describe('Simulation State Edge Cases', () => {
    it('should handle simulation state with complex health status', async () => {
      const character = await storage.createCharacter({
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
      });

      const complexHealthStatus = {
        overall: 75,
        conditions: ['stress', 'fatigue'],
        fitness: 70,
        energy: 60,
        mentalHealth: 80,
        nutrition: 85
      };

      const simulationState: SimulationStatus = {
        characterId: character.id,
        lastSimulation: new Date(),
        simulationAge: 10,
        pendingEventsCount: 3,
        nextSimulationDue: new Date(Date.now() + 7200000), // 2 hours
        healthStatus: complexHealthStatus,
        relationshipSummary: 'Complex relationship dynamics with multiple characters'
      };

      const result = await storage.createSimulationState(simulationState);
      expect(result.healthStatus).toEqual(complexHealthStatus);
      expect(result.relationshipSummary).toBe('Complex relationship dynamics with multiple characters');
    });

    it('should handle simulation state updates with null values', async () => {
      const character = await storage.createCharacter({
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
      });

      const initialState: SimulationStatus = {
        characterId: character.id,
        lastSimulation: new Date(),
        simulationAge: 5,
        pendingEventsCount: 2,
        nextSimulationDue: new Date(),
        healthStatus: { overall: 80, conditions: [], fitness: 75, energy: 70 },
        relationshipSummary: 'Initial state'
      };

      await storage.createSimulationState(initialState);

      const updates = {
        relationshipSummary: null as any,
        pendingEventsCount: 0
      };

      const result = await storage.updateSimulationState(character.id, updates);
      expect(result!.pendingEventsCount).toBe(0);
      expect(result!.relationshipSummary).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid IDs gracefully', async () => {
      const result = await storage.getCharacter('');
      expect(result).toBeNull();
    });

    it('should handle empty collections', async () => {
      const characters = await storage.getCharactersByUser('non-existent-user');
      expect(characters).toEqual([]);

      const memories = await storage.getMemoriesByCharacter('non-existent-char');
      expect(memories).toEqual([]);
    });

    it('should handle null or undefined inputs gracefully', async () => {
      // Test with null character ID
      const memories = await storage.getMemoriesByCharacter(null as any);
      expect(memories).toEqual([]);

      // Test with undefined user ID
      const characters = await storage.getCharactersByUser(undefined as any);
      expect(characters).toEqual([]);
    });

    it('should handle malformed data gracefully', async () => {
      // Create a memory with malformed tags
      const memory = await storage.createMemory({
        type: 'experience',
        content: 'Test memory',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: null as any, // Malformed tags
        relatedMemories: []
      });

      expect(memory).toBeDefined();
      expect(memory.tags).toEqual([]);
    });
  });
});