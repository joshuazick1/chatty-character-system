import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { Character, ChatMessage, Conversation } from '../../types';

describe('Chat Flow Integration Tests', () => {
  let dbService: DatabaseService;

  const mockCharacter: Character = {
    id: 'char-1',
    userId: 'user-1',
    name: 'Alex Chen',
    age: 28,
    gender: 'male',
    personality: {
      traits: { openness: 0.8, extraversion: 0.7, agreeableness: 0.6, conscientiousness: 0.8, neuroticism: 0.3 },
      values: ['creativity', 'authenticity', 'growth'],
      motivations: ['building meaningful connections', 'exploring new ideas'],
      fears: ['being misunderstood', 'failure'],
      goals: ['career success', 'personal relationships']
    },
    physical: {
      height: 175,
      weight: 70,
      build: 'mesomorph',
      hair: { color: 'black', style: 'short', length: 'short' },
      eyes: { color: 'brown', shape: 'almond' },
      skin: { tone: 'medium', type: 'normal' },
      measurements: { chest: 95, waist: 80, hips: 90, arm: 30, thigh: 55, calf: 38 },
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

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);

    // Setup initial character data
    await dbService.createCharacter(mockCharacter);
  });

  describe('Conversation and Message Storage', () => {
    it('should create and store conversations', async () => {
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Test Conversation',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: ['test'],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);
      expect(conversation).toBeDefined();
      expect(conversation.id).toBeDefined();
      expect(conversation.title).toBe('Test Conversation');
      expect(conversation.characterId).toBe(mockCharacter.id);
    });

    it('should store and retrieve chat messages', async () => {
      // Create conversation first
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Message Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);

      // Create message
      const messageData: Omit<ChatMessage, 'id'> = {
        conversationId: conversation.id,
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'Hello, this is a test message!',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: {
          personality: mockCharacter.personality,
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
          confidence: 0.9,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        }
      };

      const message = await dbService.createChatMessage(messageData);
      expect(message).toBeDefined();
      expect(message.id).toBeDefined();
      expect(message.content).toBe('Hello, this is a test message!');
      expect(message.sender).toBe('user');
    });

    it('should retrieve messages by conversation', async () => {
      // Create conversation
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Retrieval Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);

      // Add multiple messages
      const messages = ['First message', 'Second message', 'Third message'];
      for (const content of messages) {
        const messageData: Omit<ChatMessage, 'id'> = {
          conversationId: conversation.id,
          characterId: mockCharacter.id,
          userId: 'user-1',
          content,
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: {
            personality: mockCharacter.personality,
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
            confidence: 0.9,
            tokensUsed: 10,
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: [],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(messageData);
      }

      // Retrieve messages
      const retrievedMessages = await dbService.getChatMessagesByConversation(conversation.id);
      expect(retrievedMessages).toHaveLength(3);
      expect(retrievedMessages[0].content).toBe('First message');
      expect(retrievedMessages[2].content).toBe('Third message');
    });

    it('should handle conversation metadata updates', async () => {
      // Create conversation
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Metadata Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);

      // Add messages and verify metadata updates
      for (let i = 0; i < 3; i++) {
        const messageData: Omit<ChatMessage, 'id'> = {
          conversationId: conversation.id,
          characterId: mockCharacter.id,
          userId: 'user-1',
          content: `Message ${i + 1}`,
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: {
            personality: mockCharacter.personality,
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
            processingTime: 100 + i * 50, // Varying processing times
            confidence: 0.9,
            tokensUsed: 10 + i * 5, // Varying token counts
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: [],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(messageData);
      }

      // Verify conversation was updated
      const updatedConversation = await dbService.getConversation(conversation.id);
      expect(updatedConversation).toBeDefined();
      expect(updatedConversation!.messageCount).toBe(3);
    });
  });

  describe('Data Integrity and Relationships', () => {
    it('should maintain referential integrity between conversations and messages', async () => {
      // Create conversation
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Integrity Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);

      // Create message linked to conversation
      const messageData: Omit<ChatMessage, 'id'> = {
        conversationId: conversation.id,
        characterId: mockCharacter.id,
        userId: 'user-1',
        content: 'Linked message',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: {
          personality: mockCharacter.personality,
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
          confidence: 0.9,
          tokensUsed: 10,
          modelUsed: 'test',
          personalityInfluence: {},
          memoryInfluence: [],
          emotionalTriggers: [],
          decisionFactors: []
        }
      };

      const message = await dbService.createChatMessage(messageData);

      // Verify the relationship
      expect(message.conversationId).toBe(conversation.id);
      expect(message.characterId).toBe(conversation.characterId);

      // Verify we can retrieve the message through the conversation
      const messages = await dbService.getChatMessagesByConversation(conversation.id);
      expect(messages).toHaveLength(1);
      expect(messages[0].id).toBe(message.id);
    });

    it('should handle multiple conversations for the same character', async () => {
      // Create multiple conversations
      const conversations: Conversation[] = [];
      for (let i = 0; i < 3; i++) {
        const conversationData: Omit<Conversation, 'id'> = {
          characterId: mockCharacter.id,
          userId: 'user-1',
          title: `Conversation ${i + 1}`,
          startedAt: new Date(),
          lastMessageAt: new Date(),
          messageCount: 0,
          status: 'active',
          tags: [],
          participants: [{
            userId: 'user-1',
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

        const conversation = await dbService.createConversation(conversationData);
        conversations.push(conversation);
      }

      // Add a message to each conversation
      for (let i = 0; i < conversations.length; i++) {
        const messageData: Omit<ChatMessage, 'id'> = {
          conversationId: conversations[i].id,
          characterId: mockCharacter.id,
          userId: 'user-1',
          content: `Message for conversation ${i + 1}`,
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: {
            personality: mockCharacter.personality,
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
            confidence: 0.9,
            tokensUsed: 10,
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: [],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(messageData);
      }

      // Verify each conversation has its own message
      for (let i = 0; i < conversations.length; i++) {
        const messages = await dbService.getChatMessagesByConversation(conversations[i].id);
        expect(messages).toHaveLength(1);
        expect(messages[0].content).toBe(`Message for conversation ${i + 1}`);
      }
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle bulk message operations efficiently', async () => {
      // Create conversation
      const conversationData: Omit<Conversation, 'id'> = {
        characterId: mockCharacter.id,
        userId: 'user-1',
        title: 'Bulk Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: [],
        participants: [{
          userId: 'user-1',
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

      const conversation = await dbService.createConversation(conversationData);

      const startTime = Date.now();
      const messageCount = 10;

      // Add messages in bulk
      const messagePromises: Promise<ChatMessage>[] = [];
      for (let i = 0; i < messageCount; i++) {
        const messageData: Omit<ChatMessage, 'id'> = {
          conversationId: conversation.id,
          characterId: mockCharacter.id,
          userId: 'user-1',
          content: `Bulk message ${i + 1}`,
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: {
            personality: mockCharacter.personality,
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
            confidence: 0.9,
            tokensUsed: 10,
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: [],
            decisionFactors: []
          }
        };

        messagePromises.push(dbService.createChatMessage(messageData));
      }

      await Promise.all(messagePromises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // Verify all messages were created
      const messages = await dbService.getChatMessagesByConversation(conversation.id);
      expect(messages).toHaveLength(messageCount);

      // Performance check
      expect(totalTime).toBeLessThan(2000); // Should complete within 2 seconds
    });
  });
});