import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { Character, ChatMessage, Conversation, Memory, Relationship, BuildType } from '../../types';

// Mock external dependencies for E2E testing
jest.mock('../../services/AIService');
jest.mock('../../services/MemoryRetrievalService');
jest.mock('../../services/MessageProcessor');
jest.mock('../../services/LifeSimulationService');
jest.mock('../../services/ConversationContextBuilder');

describe('End-to-End User Journey Tests', () => {
  let dbService: DatabaseService;

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);
  });

  describe('Complete Character Creation to Conversation Journey', () => {
    it('should complete full journey from character creation to first conversation', async () => {
      // Step 1: Create a character
      const characterData = {
        userId: 'user-123',
        name: 'Alex Rivera',
        age: 28,
        gender: 'male',
        personality: {
          traits: { openness: 0.8, extraversion: 0.7, agreeableness: 0.6, conscientiousness: 0.8, neuroticism: 0.3 },
          values: ['authenticity', 'growth', 'connection'],
          motivations: ['building meaningful relationships', 'creative expression'],
          fears: ['being misunderstood', 'failure'],
          goals: ['career success', 'personal fulfillment']
        },
         physical: {
           height: 178,
           weight: 75,
           build: 'mesomorph' as BuildType,
           hair: { color: 'dark brown', style: 'short', length: 'short' },
           eyes: { color: 'brown', shape: 'almond' },
           skin: { tone: 'medium', type: 'normal' },
           measurements: { chest: 95, waist: 82, hips: 92, arm: 32, thigh: 58, calf: 40 },
           health: { overall: 85, conditions: [], fitness: 80, energy: 78 },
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

      const character = await dbService.createCharacter(characterData);
      expect(character).toBeDefined();
      expect(character.id).toBeDefined();
      expect(character.name).toBe('Alex Rivera');

      // Step 2: Create initial memories for the character
      const initialMemories = [
        {
          type: 'experience' as const,
          content: 'Graduated from university with a degree in computer science',
          emotionalImpact: 0.8,
          importance: 0.7,
          timestamp: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1 year ago
          tags: ['education', 'achievement'],
          relatedMemories: []
        },
        {
          type: 'experience' as const,
          content: 'Started working as a software developer at a tech startup',
          emotionalImpact: 0.6,
          importance: 0.8,
          timestamp: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000), // 6 months ago
          tags: ['career', 'work'],
          relatedMemories: []
        }
      ];

      for (const memory of initialMemories) {
        await dbService.createMemory({
          ...memory,
          tags: [...memory.tags, character.id]
        });
      }

      // Step 3: Create a conversation
      const conversationData = {
        characterId: character.id,
        userId: character.userId,
        title: 'Getting to know each other',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active' as const,
        tags: ['introduction'],
        participants: [{
          userId: character.userId,
          role: 'owner' as const,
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
      expect(conversation.characterId).toBe(character.id);

      // Step 4: Exchange initial messages
      const userMessage: Omit<ChatMessage, 'id'> = {
        conversationId: conversation.id,
        characterId: character.id,
        userId: character.userId,
        content: 'Hi Alex! I\'m excited to chat with you. How have you been?',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: {
          personality: character.personality,
          emotionalState: {
            primaryMood: 'curious',
            intensity: 0.7,
            secondaryEmotions: ['interested'],
            triggers: ['new conversation'],
            stability: 0.8,
            valence: 0.4,
            arousal: 0.5
          },
          recentMemories: [],
          currentSituation: 'starting conversation',
          conversationState: {
            topic: 'introduction',
            depth: 1,
            engagement: 0.8,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'curious',
            relationshipContext: {
              trust: 0.5,
              familiarity: 0.2,
              rapport: 0.3,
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
          confidence: 0.9,
          tokensUsed: 12,
          modelUsed: 'test-model',
          personalityInfluence: { openness: 0.8, extraversion: 0.7 },
          memoryInfluence: [],
          emotionalTriggers: ['greeting'],
          decisionFactors: []
        }
      };

      const savedUserMessage = await dbService.createChatMessage(userMessage);
      expect(savedUserMessage).toBeDefined();
      expect(savedUserMessage.content).toBe('Hi Alex! I\'m excited to chat with you. How have you been?');

      // Step 5: Simulate character response
      const characterMessage: Omit<ChatMessage, 'id'> = {
        conversationId: conversation.id,
        characterId: character.id,
        userId: character.userId,
        content: 'Hi! I\'ve been doing well, thanks for asking. Work has been keeping me busy but I\'m enjoying the challenges. How about you?',
        sender: 'character',
        messageType: 'text',
        timestamp: new Date(),
        context: {
          personality: character.personality,
          emotionalState: {
            primaryMood: 'positive',
            intensity: 0.6,
            secondaryEmotions: ['engaged'],
            triggers: ['user greeting'],
            stability: 0.9,
            valence: 0.6,
            arousal: 0.4
          },
          recentMemories: [],
          currentSituation: 'responding to greeting',
          conversationState: {
            topic: 'casual chat',
            depth: 2,
            engagement: 0.9,
            lastActivity: new Date(),
            turnCount: 2,
            dominantEmotion: 'positive',
            relationshipContext: {
              trust: 0.6,
              familiarity: 0.3,
              rapport: 0.5,
              tension: 0.0,
              recentInteractions: []
            }
          },
          contextWindow: {
            messages: [savedUserMessage],
            maxTokens: 4000,
            currentTokens: 120,
            keyPoints: ['User greeted and asked about well-being']
          }
        },
        metadata: {
          processingTime: 200,
          confidence: 0.85,
          tokensUsed: 28,
          modelUsed: 'test-model',
          personalityInfluence: { extraversion: 0.7, agreeableness: 0.6 },
          memoryInfluence: [],
          emotionalTriggers: ['positive response'],
          decisionFactors: []
        }
      };

      const savedCharacterMessage = await dbService.createChatMessage(characterMessage);
      expect(savedCharacterMessage).toBeDefined();
      expect(savedCharacterMessage.sender).toBe('character');

      // Step 6: Verify conversation state
      const updatedConversation = await dbService.getConversation(conversation.id);
      expect(updatedConversation).toBeDefined();
      expect(updatedConversation!.messageCount).toBe(2);
      expect(updatedConversation!.status).toBe('active');

      // Step 7: Verify message retrieval
      const messages = await dbService.getChatMessagesByConversation(conversation.id);
      expect(messages).toHaveLength(2);
      expect(messages[0].sender).toBe('user');
      expect(messages[1].sender).toBe('character');
    });

    it('should handle character development through multiple conversations', async () => {
      // Create character
      const character = await dbService.createCharacter({
        userId: 'user-456',
        name: 'Sarah Chen',
        age: 32,
        gender: 'female',
        personality: {
          traits: { openness: 0.7, extraversion: 0.8, agreeableness: 0.9, conscientiousness: 0.6, neuroticism: 0.4 },
          values: ['empathy', 'growth', 'community'],
          motivations: ['helping others', 'learning new things'],
          fears: ['isolation', 'failure'],
          goals: ['building strong relationships', 'personal growth']
        },
        physical: {
          height: 165,
          weight: 58,
          build: 'ectomorph',
          hair: { color: 'black', style: 'long', length: 'long' },
          eyes: { color: 'dark brown', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 85, waist: 68, hips: 88, arm: 25, thigh: 48, calf: 32 },
          health: { overall: 90, conditions: [], fitness: 85, energy: 82 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 98,
            strength: 75,
            dexterity: 95,
            endurance: 85,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
         memories: [],
         relationships: []
      });

      // Create multiple conversations over time
      const conversations = [];
      const topics = ['Introduction', 'Work Discussion', 'Personal Growth', 'Future Plans'];

      for (let i = 0; i < topics.length; i++) {
        const conversationData = {
          characterId: character.id,
          userId: character.userId,
          title: topics[i],
          startedAt: new Date(Date.now() - (topics.length - i) * 24 * 60 * 60 * 1000), // Spread over days
          lastMessageAt: new Date(Date.now() - (topics.length - i) * 24 * 60 * 60 * 1000),
          messageCount: 0,
          status: 'active' as const,
          tags: [topics[i].toLowerCase().replace(' ', '-')],
          participants: [{
            userId: character.userId,
            role: 'owner' as const,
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

        // Add some messages to each conversation
        for (let j = 0; j < 3; j++) {
          const message: Omit<ChatMessage, 'id'> = {
            conversationId: conversation.id,
            characterId: character.id,
            userId: character.userId,
            content: `Message ${j + 1} in ${topics[i]} conversation`,
            sender: j % 2 === 0 ? 'user' : 'character',
            messageType: 'text',
            timestamp: new Date(),
            context: {
              personality: character.personality,
              emotionalState: {
                primaryMood: 'engaged',
                intensity: 0.7,
                secondaryEmotions: ['interested'],
                triggers: ['conversation'],
                stability: 0.8,
                valence: 0.5,
                arousal: 0.4
              },
              recentMemories: [],
              currentSituation: topics[i].toLowerCase(),
              conversationState: {
                topic: topics[i].toLowerCase(),
                depth: j + 1,
                engagement: 0.8,
                lastActivity: new Date(),
                turnCount: j + 1,
                dominantEmotion: 'engaged',
                relationshipContext: {
                  trust: 0.7,
                  familiarity: 0.6,
                  rapport: 0.8,
                  tension: 0.0,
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
              processingTime: 180,
              confidence: 0.88,
              tokensUsed: 15,
              modelUsed: 'test-model',
              personalityInfluence: { agreeableness: 0.9, extraversion: 0.8 },
              memoryInfluence: [],
              emotionalTriggers: ['engagement'],
              decisionFactors: []
            }
          };

          await dbService.createChatMessage(message);
        }
      }

      // Verify character has multiple conversations
      expect(conversations).toHaveLength(4);

      // Verify total messages across all conversations
      let totalMessages = 0;
      for (const conv of conversations) {
        const messages = await dbService.getChatMessagesByConversation(conv.id);
        totalMessages += messages.length;
      }
      expect(totalMessages).toBe(12); // 4 conversations * 3 messages each
    });
  });

  describe('Memory Formation and Retrieval Journey', () => {
    it('should create memories from conversations and retrieve them', async () => {
      // Create character
      const character = await dbService.createCharacter({
        userId: 'user-memory',
        name: 'Jordan Blake',
        age: 35,
        gender: 'non-binary',
        personality: {
          traits: { openness: 0.9, extraversion: 0.5, agreeableness: 0.8, conscientiousness: 0.7, neuroticism: 0.2 },
          values: ['creativity', 'learning', 'authenticity'],
          motivations: ['exploring new ideas', 'helping others learn'],
          fears: ['being judged', 'missing opportunities'],
          goals: ['writing a book', 'teaching workshops']
        },
        physical: {
          height: 172,
          weight: 68,
          build: 'ectomorph',
          hair: { color: 'auburn', style: 'medium', length: 'medium' },
          eyes: { color: 'green', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 88, waist: 74, hips: 90, arm: 28, thigh: 52, calf: 36 },
          health: { overall: 88, conditions: [], fitness: 82, energy: 80 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 96,
            strength: 78,
            dexterity: 92,
            endurance: 84,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
         memories: [],
         relationships: []
      });

      // Create conversation about a significant event
      const conversation = await dbService.createConversation({
        characterId: character.id,
        userId: character.userId,
        title: 'Discussing Career Change',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: ['career', 'change', 'important'],
        participants: [{
          userId: character.userId,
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
      });

      // Add conversation messages that should form memories
      const conversationMessages = [
        'I\'ve been thinking about changing careers. I\'m a teacher but I want to write full-time.',
        'That sounds exciting! What made you decide to pursue writing?',
        'I\'ve always loved writing stories and sharing ideas. Teaching pays the bills but doesn\'t fulfill me creatively.',
        'I understand. It\'s brave to follow your passion. Have you started writing your book yet?',
        'Yes! I\'ve been working on it for 6 months. It\'s about personal growth and finding your true calling.'
      ];

      for (let i = 0; i < conversationMessages.length; i++) {
        const message: Omit<ChatMessage, 'id'> = {
          conversationId: conversation.id,
          characterId: character.id,
          userId: character.userId,
          content: conversationMessages[i],
          sender: i % 2 === 0 ? 'character' : 'user',
          messageType: 'text',
          timestamp: new Date(Date.now() + i * 60000), // 1 minute apart
          context: {
            personality: character.personality,
            emotionalState: {
              primaryMood: i < 2 ? 'thoughtful' : 'excited',
              intensity: 0.7,
              secondaryEmotions: ['reflective'],
              triggers: ['career discussion'],
              stability: 0.8,
              valence: 0.6,
              arousal: 0.5
            },
            recentMemories: [],
            currentSituation: 'discussing career aspirations',
            conversationState: {
              topic: 'career change',
              depth: Math.floor(i / 2) + 1,
              engagement: 0.9,
              lastActivity: new Date(),
              turnCount: i + 1,
              dominantEmotion: 'thoughtful',
              relationshipContext: {
                trust: 0.8,
                familiarity: 0.7,
                rapport: 0.9,
                tension: 0.0,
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
            processingTime: 200,
            confidence: 0.9,
            tokensUsed: 25,
            modelUsed: 'test-model',
            personalityInfluence: { openness: 0.9, conscientiousness: 0.7 },
            memoryInfluence: [],
            emotionalTriggers: ['career discussion'],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(message);
      }

      // Create memories based on the conversation
      const conversationMemories = [
        {
          type: 'conversation' as const,
          content: 'Discussed career change from teaching to full-time writing',
          emotionalImpact: 0.8,
          importance: 0.9,
          timestamp: new Date(),
          tags: ['career', 'writing', 'aspirations', 'change', character.id],
          relatedMemories: []
        },
        {
          type: 'experience' as const,
          content: 'Shared that I\'ve been working on a book about personal growth for 6 months',
          emotionalImpact: 0.7,
          importance: 0.8,
          timestamp: new Date(),
          tags: ['writing', 'book', 'personal-growth', character.id],
          relatedMemories: []
        },
        {
          type: 'experience' as const,
          content: 'Expressed feeling unfulfilled by teaching despite it paying the bills',
          emotionalImpact: -0.3,
          importance: 0.7,
          timestamp: new Date(),
          tags: ['teaching', 'fulfillment', 'career-dissatisfaction', character.id],
          relatedMemories: []
        }
      ];

      for (const memory of conversationMemories) {
        await dbService.createMemory(memory);
      }

      // Test memory retrieval
      const allMemories = await dbService.getMemoriesByCharacter(character.id);
      expect(allMemories).toHaveLength(3);

      // Verify memory content and importance
      const careerMemory = allMemories.find(m => m.tags.includes('career'));
      expect(careerMemory).toBeDefined();
      expect(careerMemory!.importance).toBe(0.9);
      expect(careerMemory!.emotionalImpact).toBe(0.8);

      // Create a new conversation that should reference these memories
      const followUpConversation = await dbService.createConversation({
        characterId: character.id,
        userId: character.userId,
        title: 'Writing Progress Update',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: ['writing', 'progress'],
        participants: [{
          userId: character.userId,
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
      });

      // Add a message that should trigger memory recall
      const recallMessage: Omit<ChatMessage, 'id'> = {
        conversationId: followUpConversation.id,
        characterId: character.id,
        userId: character.userId,
        content: 'How is your book coming along? You mentioned you were working on it.',
        sender: 'user',
        messageType: 'text',
        timestamp: new Date(),
        context: {
          personality: character.personality,
          emotionalState: {
            primaryMood: 'curious',
            intensity: 0.6,
            secondaryEmotions: ['interested'],
            triggers: ['follow-up question'],
            stability: 0.8,
            valence: 0.4,
            arousal: 0.3
          },
          recentMemories: [], // This would normally be populated by memory retrieval service
          currentSituation: 'discussing writing progress',
          conversationState: {
            topic: 'writing progress',
            depth: 1,
            engagement: 0.8,
            lastActivity: new Date(),
            turnCount: 1,
            dominantEmotion: 'curious',
            relationshipContext: {
              trust: 0.8,
              familiarity: 0.8,
              rapport: 0.9,
              tension: 0.0,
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
          processingTime: 180,
          confidence: 0.88,
          tokensUsed: 18,
          modelUsed: 'test-model',
          personalityInfluence: { openness: 0.9, extraversion: 0.5 },
          memoryInfluence: [], // This would normally reference the book-writing memory
          emotionalTriggers: ['progress inquiry'],
          decisionFactors: []
        }
      };

      await dbService.createChatMessage(recallMessage);

      // Verify the conversation and memory integration
      const followUpMessages = await dbService.getChatMessagesByConversation(followUpConversation.id);
      expect(followUpMessages).toHaveLength(1);
      expect(followUpMessages[0].content).toContain('book');
    });

    it('should handle memory aging and importance evolution', async () => {
      // Create character
      const character = await dbService.createCharacter({
        userId: 'user-aging',
        name: 'Morgan Lee',
        age: 45,
        gender: 'male',
        personality: {
          traits: { openness: 0.6, extraversion: 0.4, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
          values: ['stability', 'family', 'achievement'],
          motivations: ['providing for family', 'building legacy'],
          fears: ['financial insecurity', 'health issues'],
          goals: ['financial security', 'family well-being']
        },
        physical: {
          height: 180,
          weight: 85,
          build: 'mesomorph',
          hair: { color: 'salt and pepper', style: 'short', length: 'short' },
          eyes: { color: 'blue', shape: 'almond' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 100, waist: 88, hips: 94, arm: 35, thigh: 60, calf: 42 },
          health: { overall: 82, conditions: [], fitness: 78, energy: 75 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 90,
            strength: 88,
            dexterity: 85,
            endurance: 82,
            sensory: 98,
            limitations: [],
            adaptations: []
          }
        },
         memories: [],
         relationships: []
      });

      // Create memories with different ages and importance levels
      const memories = [
        {
          type: 'experience' as const,
          content: 'Got married 20 years ago',
          emotionalImpact: 0.9,
          importance: 0.95, // Very important, stable
          timestamp: new Date(Date.now() - 20 * 365 * 24 * 60 * 60 * 1000), // 20 years ago
          tags: ['marriage', 'family', 'milestone', character.id],
          relatedMemories: [],
          lastAccessed: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Accessed 30 days ago
          accessCount: 50,
          decayRate: 0.02, // Very slow decay
          consolidationLevel: 0.98,
          originalImportance: 0.95
        },
        {
          type: 'experience' as const,
          content: 'Got promoted at work last month',
          emotionalImpact: 0.7,
          importance: 0.8, // Important but recent
          timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
          tags: ['career', 'promotion', 'achievement', character.id],
          relatedMemories: [],
          lastAccessed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // Accessed 2 days ago
          accessCount: 5,
          decayRate: 0.1, // Moderate decay
          consolidationLevel: 0.7,
          originalImportance: 0.8
        },
        {
          type: 'experience' as const,
          content: 'Had coffee with a friend yesterday',
          emotionalImpact: 0.3,
          importance: 0.3, // Not very important
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
          tags: ['social', 'coffee', 'casual', character.id],
          relatedMemories: [],
          lastAccessed: new Date(), // Accessed today
          accessCount: 1,
          decayRate: 0.3, // Fast decay
          consolidationLevel: 0.3,
          originalImportance: 0.3
        }
      ];

      for (const memory of memories) {
        await dbService.createMemory(memory);
      }

      // Retrieve memories and verify aging effects
      const retrievedMemories = await dbService.getMemoriesByCharacter(character.id);
      expect(retrievedMemories).toHaveLength(3);

      // Find memories by importance and age
      const marriageMemory = retrievedMemories.find(m => m.tags.includes('marriage'));
      const promotionMemory = retrievedMemories.find(m => m.tags.includes('promotion'));
      const coffeeMemory = retrievedMemories.find(m => m.tags.includes('coffee'));

      expect(marriageMemory).toBeDefined();
      expect(promotionMemory).toBeDefined();
      expect(coffeeMemory).toBeDefined();

      // Verify memory properties
      expect(marriageMemory!.importance).toBe(0.95); // Should maintain high importance
      expect(marriageMemory!.accessCount).toBe(50); // High access count
      expect(marriageMemory!.consolidationLevel).toBe(0.98); // Highly consolidated

      expect(promotionMemory!.importance).toBe(0.8); // Should maintain importance
      expect(promotionMemory!.accessCount).toBe(5); // Moderate access count

      expect(coffeeMemory!.importance).toBe(0.3); // Low importance
      expect(coffeeMemory!.accessCount).toBe(1); // Low access count
    });
  });

  describe('Relationship Development Journey', () => {
    it('should track relationship evolution through conversations', async () => {
      // Create two characters
      const character1 = await dbService.createCharacter({
        userId: 'user-rel1',
        name: 'Emma Watson',
        age: 25,
        gender: 'female',
        personality: {
          traits: { openness: 0.8, extraversion: 0.9, agreeableness: 0.8, conscientiousness: 0.7, neuroticism: 0.3 },
          values: ['friendship', 'loyalty', 'growth'],
          motivations: ['building connections', 'helping others'],
          fears: ['being alone', 'conflict'],
          goals: ['strong friendships', 'community involvement']
        },
        physical: {
          height: 168,
          weight: 60,
          build: 'ectomorph',
          hair: { color: 'brown', style: 'long', length: 'long' },
          eyes: { color: 'hazel', shape: 'round' },
          skin: { tone: 'medium', type: 'normal' },
          measurements: { chest: 88, waist: 70, hips: 90, arm: 27, thigh: 50, calf: 34 },
          health: { overall: 92, conditions: [], fitness: 88, energy: 85 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 98,
            strength: 78,
            dexterity: 95,
            endurance: 90,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
         memories: [],
         relationships: []
      });

      const character2 = await dbService.createCharacter({
        userId: 'user-rel2',
        name: 'James Rodriguez',
        age: 27,
        gender: 'male',
        personality: {
          traits: { openness: 0.7, extraversion: 0.6, agreeableness: 0.9, conscientiousness: 0.8, neuroticism: 0.4 },
          values: ['integrity', 'family', 'achievement'],
          motivations: ['building trust', 'personal growth'],
          fears: ['disappointment', 'failure'],
          goals: ['successful career', 'meaningful relationships']
        },
        physical: {
          height: 175,
          weight: 78,
          build: 'mesomorph',
          hair: { color: 'black', style: 'short', length: 'short' },
          eyes: { color: 'brown', shape: 'almond' },
          skin: { tone: 'medium', type: 'normal' },
          measurements: { chest: 98, waist: 84, hips: 92, arm: 33, thigh: 58, calf: 40 },
          health: { overall: 90, conditions: [], fitness: 85, energy: 82 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 95,
            strength: 88,
            dexterity: 88,
            endurance: 92,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
         memories: [],
         relationships: []
      });

      // Create initial relationship
      const initialRelationship: Omit<Relationship, 'id'> = {
        characterId: character1.id,
        type: 'friend',
        strength: 0.3, // Starting as acquaintances
        trust: 0.4,
        familiarity: 0.2,
        rapport: 0.3,
        tension: 0.1,
        lastInteraction: new Date(),
        history: [{
          id: 'event-1',
          type: 'positive',
          description: 'Initial meeting at a mutual friend\'s party',
          impact: 0.2,
          timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 1 week ago
        }]
      };

      const relationship = await dbService.createRelationship(initialRelationship);

      // Create conversation that develops the relationship
      const conversation = await dbService.createConversation({
        characterId: character1.id,
        userId: character1.userId,
        title: 'Getting to know James',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: ['friendship', 'introduction'],
        participants: [{
          userId: character1.userId,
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
      });

      // Add conversation messages that build the relationship
      const relationshipMessages = [
        'Hi James! It was great meeting you at Sarah\'s party last week.',
        'Hey Emma! Yeah, it was a fun night. I enjoyed our conversation about travel.',
        'Me too! You mentioned wanting to visit Japan. What interests you most about it?',
        'The culture and food mainly. I love trying new cuisines. Have you been?',
        'Yes! I spent a month there last year teaching English. The temples are amazing.',
        'That sounds incredible! I\'d love to hear more about your experiences there.'
      ];

      for (let i = 0; i < relationshipMessages.length; i++) {
        const message: Omit<ChatMessage, 'id'> = {
          conversationId: conversation.id,
          characterId: character1.id,
          userId: character1.userId,
          content: relationshipMessages[i],
          sender: i % 2 === 0 ? 'character' : 'user',
          messageType: 'text',
          timestamp: new Date(Date.now() + i * 300000), // 5 minutes apart
          context: {
            personality: character1.personality,
            emotionalState: {
              primaryMood: 'positive',
              intensity: 0.7,
              secondaryEmotions: ['engaged', 'friendly'],
              triggers: ['getting to know someone'],
              stability: 0.9,
              valence: 0.7,
              arousal: 0.5
            },
            recentMemories: [],
            currentSituation: 'building friendship',
            conversationState: {
              topic: 'travel and shared interests',
              depth: Math.floor(i / 2) + 1,
              engagement: 0.9,
              lastActivity: new Date(),
              turnCount: i + 1,
              dominantEmotion: 'positive',
              relationshipContext: {
                trust: 0.6,
                familiarity: 0.5,
                rapport: 0.7,
                tension: 0.0,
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
            processingTime: 220,
            confidence: 0.9,
            tokensUsed: 20,
            modelUsed: 'test-model',
            personalityInfluence: { extraversion: 0.9, agreeableness: 0.8 },
            memoryInfluence: [],
            emotionalTriggers: ['positive interaction'],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(message);
      }

      // Update relationship based on conversation
      const updatedRelationship = {
        ...relationship,
        strength: 0.7, // Relationship strengthened
        trust: 0.8,
        familiarity: 0.7,
        rapport: 0.8,
        lastInteraction: new Date(),
        history: [
          ...relationship.history,
           {
             id: 'event-2',
             type: 'positive' as const,
             description: 'Had a great conversation about travel experiences',
             impact: 0.4,
             timestamp: new Date()
           }
        ]
      };

      await dbService.updateRelationship(relationship.id, updatedRelationship);

      // Verify relationship development
      const finalRelationship = await dbService.getRelationshipsByCharacter(character1.id);
      expect(finalRelationship).toHaveLength(1);
      expect(finalRelationship[0].strength).toBe(0.7);
      expect(finalRelationship[0].trust).toBe(0.8);
      expect(finalRelationship[0].rapport).toBe(0.8);
      expect(finalRelationship[0].history).toHaveLength(2);

      // Verify conversation captured the relationship development
      const conversationMessages = await dbService.getChatMessagesByConversation(conversation.id);
      expect(conversationMessages).toHaveLength(6);
      expect(conversationMessages[0].content).toContain('meeting you at Sarah\'s party');
      expect(conversationMessages[5].content).toContain('experiences there');
    });
  });

  describe('Complex Multi-Character Interaction Journey', () => {
    it('should handle complex interactions between multiple characters', async () => {
      // Create multiple characters
      const characters = [];
      const characterData = [
        {
          userId: 'user-multi1',
          name: 'Alex Kim',
          age: 30,
          gender: 'male',
          personality: {
            traits: { openness: 0.8, extraversion: 0.7, agreeableness: 0.6, conscientiousness: 0.8, neuroticism: 0.3 },
            values: ['innovation', 'teamwork', 'excellence'],
            motivations: ['building great products', 'mentoring others'],
            fears: ['missing deadlines', 'team conflict'],
            goals: ['tech startup success', 'industry recognition']
          }
        },
        {
          userId: 'user-multi2',
          name: 'Maria Garcia',
          age: 28,
          gender: 'female',
          personality: {
            traits: { openness: 0.9, extraversion: 0.8, agreeableness: 0.9, conscientiousness: 0.7, neuroticism: 0.4 },
            values: ['collaboration', 'diversity', 'growth'],
            motivations: ['creating inclusive environments', 'learning from others'],
            fears: ['being misunderstood', 'cultural barriers'],
            goals: ['diverse team building', 'cultural exchange']
          }
        },
        {
          userId: 'user-multi3',
          name: 'David Chen',
          age: 35,
          gender: 'male',
          personality: {
            traits: { openness: 0.6, extraversion: 0.4, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.2 },
            values: ['stability', 'quality', 'tradition'],
            motivations: ['maintaining standards', 'preserving knowledge'],
            fears: ['rapid change', 'losing expertise'],
            goals: ['institutional knowledge', 'quality assurance']
          }
        }
      ];

      for (const data of characterData) {
        const character = await dbService.createCharacter({
          ...data,
          physical: {
            height: 170 + Math.random() * 20,
            weight: 60 + Math.random() * 30,
            build: 'mesomorph',
            hair: { color: 'brown', style: 'short', length: 'short' },
            eyes: { color: 'brown', shape: 'almond' },
            skin: { tone: 'medium', type: 'normal' },
            measurements: { chest: 90, waist: 78, hips: 88, arm: 30, thigh: 52, calf: 36 },
            health: { overall: 85, conditions: [], fitness: 80, energy: 78 },
            injuries: [],
            adaptations: [],
            functionalCapabilities: {
              mobility: 95,
              strength: 82,
              dexterity: 88,
              endurance: 85,
              sensory: 100,
              limitations: [],
              adaptations: []
            }
          },
          memories: [],
          relationships: []
        });
        characters.push(character);
      }

      // Create relationships between characters
      const relationships = [];
      for (let i = 0; i < characters.length; i++) {
        for (let j = i + 1; j < characters.length; j++) {
          const relationship: Omit<Relationship, 'id'> = {
            characterId: characters[i].id,
            type: 'professional',
            strength: 0.5,
            trust: 0.6,
            familiarity: 0.4,
            rapport: 0.5,
            tension: 0.1,
            lastInteraction: new Date(),
             history: [{
               id: `rel-${i}-${j}`,
               type: 'neutral' as const,
               description: 'Colleagues working on the same project',
               impact: 0.1,
               timestamp: new Date()
             }]
          };
          const createdRelationship = await dbService.createRelationship(relationship);
          relationships.push(createdRelationship);
        }
      }

      // Create a group conversation
      const groupConversation = await dbService.createConversation({
        characterId: characters[0].id, // Using first character as the "owner"
        userId: characters[0].userId,
        title: 'Team Project Discussion',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 0,
        status: 'active',
        tags: ['team', 'project', 'collaboration'],
        participants: characters.map(char => ({
          userId: char.userId,
          role: 'participant' as const,
          joinedAt: new Date(),
          lastSeenAt: new Date()
        })),
        metadata: {
          totalTokens: 0,
          averageResponseTime: 0,
          dominantTopics: [],
          emotionalArc: [],
          memoryReferences: [],
          relationshipChanges: []
        }
      });

      // Add group conversation messages
      const groupMessages = [
        'Hey team, let\'s discuss the new feature requirements.',
        'I think we should focus on user experience first.',
        'Agreed, but we also need to consider technical constraints.',
        'What about security implications?',
        'Good point. Let\'s create a balanced approach.',
        'I can help with the implementation details.'
      ];

      for (let i = 0; i < groupMessages.length; i++) {
        const message: Omit<ChatMessage, 'id'> = {
          conversationId: groupConversation.id,
          characterId: characters[i % characters.length].id,
          userId: characters[i % characters.length].userId,
          content: groupMessages[i],
          sender: 'character',
          messageType: 'text',
          timestamp: new Date(Date.now() + i * 600000), // 10 minutes apart
          context: {
            personality: characters[i % characters.length].personality,
            emotionalState: {
              primaryMood: 'focused',
              intensity: 0.6,
              secondaryEmotions: ['collaborative'],
              triggers: ['team discussion'],
              stability: 0.8,
              valence: 0.5,
              arousal: 0.4
            },
            recentMemories: [],
            currentSituation: 'team collaboration',
            conversationState: {
              topic: 'project requirements',
              depth: Math.floor(i / 2) + 1,
              engagement: 0.8,
              lastActivity: new Date(),
              turnCount: i + 1,
              dominantEmotion: 'focused',
              relationshipContext: {
                trust: 0.7,
                familiarity: 0.6,
                rapport: 0.7,
                tension: 0.0,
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
            processingTime: 250,
            confidence: 0.88,
            tokensUsed: 18,
            modelUsed: 'test-model',
            personalityInfluence: characters[i % characters.length].personality.traits,
            memoryInfluence: [],
            emotionalTriggers: ['collaboration'],
            decisionFactors: []
          }
        };

        await dbService.createChatMessage(message);
      }

      // Verify complex interaction results
      expect(characters).toHaveLength(3);
      expect(relationships).toHaveLength(3); // 3 pairwise relationships

      const groupMessagesRetrieved = await dbService.getChatMessagesByConversation(groupConversation.id);
      expect(groupMessagesRetrieved).toHaveLength(6);

      // Verify each character participated
      const participantIds = new Set(groupMessagesRetrieved.map(m => m.characterId));
      expect(participantIds.size).toBe(3);

      // Verify conversation metadata
      const finalConversation = await dbService.getConversation(groupConversation.id);
      expect(finalConversation!.messageCount).toBe(6);
      expect(finalConversation!.participants).toHaveLength(3);
    });
  });
});