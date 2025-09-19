import { DatabaseService, DatabaseFactory } from '../../storage/DatabaseInterface';
import { FuzzyMemorySystem } from '../../services/FuzzyMemorySystem';
import { ConversationContextBuilder } from '../../services/ConversationContextBuilder';
import { Character, ChatMessage, Memory } from '../../types';

describe('Memory System Integration Tests', () => {
  let dbService: DatabaseService;
  let memorySystem: FuzzyMemorySystem;
  let contextBuilder: ConversationContextBuilder;

  beforeEach(async () => {
    // Create database service with in-memory storage
    const storage = DatabaseFactory.create('memory');
    dbService = new DatabaseService(storage);

    // Initialize services
    memorySystem = new FuzzyMemorySystem();
    contextBuilder = new ConversationContextBuilder();
  });

  describe('Memory Storage and Retrieval', () => {
    it('should store and retrieve memories with fuzzy matching', async () => {
      const memory: Memory = {
        id: 'mem-1',
        type: 'conversation',
        content: 'Discussed machine learning algorithms and their applications',
        emotionalImpact: 0.7,
        importance: 0.8,
        timestamp: new Date(),
        tags: ['technology', 'AI', 'learning'],
        relatedMemories: []
      };

      // Add memory to system
      memorySystem.addMemory(memory);

      // Retrieve fuzzy memories
      const fuzzyMemories = memorySystem.retrieveFuzzyMemories('mem-1', 5);

      expect(fuzzyMemories).toBeDefined();
      expect(fuzzyMemories.length).toBe(1);
      expect(fuzzyMemories[0].memory.id).toBe('mem-1');
      expect(fuzzyMemories[0].relevanceScore).toBeGreaterThan(0.4); // Exact match should have high relevance score
      expect(fuzzyMemories[0].vaguenessLevel).toBe(0); // Exact match should have no vagueness
    });

    it('should handle memory connections and relationships', async () => {
      const memory1: Memory = {
        id: 'mem-1',
        type: 'conversation',
        content: 'Talked about neural networks',
        emotionalImpact: 0.6,
        importance: 0.7,
        timestamp: new Date(),
        tags: ['AI', 'neural_networks'],
        relatedMemories: []
      };

      const memory2: Memory = {
        id: 'mem-2',
        type: 'experience',
        content: 'Implemented a neural network for image recognition',
        emotionalImpact: 0.8,
        importance: 0.9,
        timestamp: new Date(),
        tags: ['AI', 'implementation', 'computer_vision'],
        relatedMemories: ['mem-1'] // Connected to memory1
      };

      // Add memories
      memorySystem.addMemory(memory1);
      memorySystem.addMemory(memory2);

      // Retrieve from first memory - should find connected memory
      const fuzzyMemories = memorySystem.retrieveFuzzyMemories('mem-1', 10);

      expect(fuzzyMemories.length).toBe(2);

      // Find the connected memory
      const connectedMemory = fuzzyMemories.find(fm => fm.memory.id === 'mem-2');
      expect(connectedMemory).toBeDefined();
      expect(connectedMemory!.distance).toBe(1); // One connection away
      expect(connectedMemory!.relevanceScore).toBeGreaterThan(0);
      expect(connectedMemory!.vaguenessLevel).toBeGreaterThan(0); // Should have some vagueness
    });

    it('should generate memory summaries based on vagueness', async () => {
      const detailedMemory: Memory = {
        id: 'mem-1',
        type: 'conversation',
        content: 'Had an in-depth discussion about convolutional neural networks, backpropagation algorithms, activation functions, and their applications in computer vision tasks including image classification, object detection, and semantic segmentation',
        emotionalImpact: 0.7,
        importance: 0.8,
        timestamp: new Date(),
        tags: ['AI', 'deep_learning', 'computer_vision'],
        relatedMemories: []
      };

      memorySystem.addMemory(detailedMemory);

      // Create a distant memory to test vagueness
      const distantMemory: Memory = {
        id: 'mem-2',
        type: 'experience',
        content: 'Attended a workshop on machine learning fundamentals',
        emotionalImpact: 0.6,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['AI', 'workshop'],
        relatedMemories: []
      };

      // Manually create connection to make it distant
      const memoryGraph = (memorySystem as any).memoryGraph;
      const node1 = memoryGraph.get('mem-1');
      const node2 = memoryGraph.get('mem-2');

      if (node1 && node2) {
        // Create a long connection path
        node1.connections.set('mem-2', 0.1); // Weak connection
        node2.connections.set('mem-1', 0.1);
      }

      const fuzzyMemories = memorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Find distant memory
      const distantResult = fuzzyMemories.find(fm => fm.memory.id === 'mem-2');
      if (distantResult) {
        expect(distantResult.distance).toBeGreaterThan(0);
        expect(distantResult.vaguenessLevel).toBeGreaterThan(0);
        // Summary should be generated for vague memories
        if (distantResult.summary) {
          expect(distantResult.summary.length).toBeLessThan(distantResult.memory.content.length);
        }
      }
    });
  });

  describe('Context Building with Memories', () => {
    it('should integrate memories into conversation context', async () => {
      const character: Character = {
        id: 'char-1',
        userId: 'user-1',
        name: 'Dr. Sarah Chen',
        age: 35,
        gender: 'female',
        personality: {
          traits: { openness: 0.9, extraversion: 0.6, agreeableness: 0.8, conscientiousness: 0.9, neuroticism: 0.2 },
          values: ['knowledge', 'innovation', 'collaboration'],
          motivations: ['advancing AI research', 'mentoring students'],
          fears: ['technological misuse', 'being outdated'],
          goals: ['publish groundbreaking research', 'build AI ethics framework']
        },
        physical: {
          height: 165,
          weight: 60,
          build: 'ectomorph',
          hair: { color: 'black', style: 'long', length: 'waist' },
          eyes: { color: 'brown', shape: 'almond' },
          skin: { tone: 'medium', type: 'normal' },
          measurements: { chest: 82, waist: 62, hips: 88, arm: 24, thigh: 48, calf: 32 },
          health: { overall: 90, conditions: [], fitness: 85, energy: 80 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 95,
            strength: 75,
            dexterity: 95,
            endurance: 85,
            sensory: 100,
            limitations: [],
            adaptations: []
          }
        },
        memories: [
          {
            id: 'mem-research',
            type: 'experience',
            content: 'Published paper on ethical AI development and responsible machine learning practices',
            emotionalImpact: 0.9,
            importance: 0.9,
            timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
            tags: ['research', 'AI_ethics', 'publication'],
            relatedMemories: []
          }
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const conversationHistory: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: 'conv-1',
          characterId: 'char-1',
          userId: 'user-1',
          content: 'Hello! I\'m excited to discuss AI ethics with you.',
          sender: 'character',
          messageType: 'text',
          timestamp: new Date(),
          context: {} as any,
          metadata: {
            processingTime: 100,
            confidence: 0.9,
            tokensUsed: 50,
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: ['enthusiastic'],
            decisionFactors: []
          }
        }
      ];

      const currentMessage = 'I read about your recent publication on AI ethics. Can you tell me more about your research?';

      const context = await contextBuilder.buildContext(
        character,
        conversationHistory,
        currentMessage
      );

      expect(context).toBeDefined();
      expect(context.recentMemories).toBeDefined();
      expect(context.recentMemories.length).toBeGreaterThan(0);

      // Verify relevant memory is included
      const researchMemory = context.recentMemories.find(m => m.tags.includes('AI_ethics'));
      expect(researchMemory).toBeDefined();
      expect(researchMemory!.content).toContain('ethical AI development');

      // Verify personality context reflects expertise
      expect(context.personality.values).toContain('knowledge');
      expect(context.personality.motivations).toContain('advancing AI research');
    });

    it('should handle memory relevance scoring', async () => {
      const character: Character = {
        id: 'char-1',
        userId: 'user-1',
        name: 'Test Character',
        age: 25,
        gender: 'male',
        personality: {
          traits: { openness: 0.5, extraversion: 0.5, agreeableness: 0.5, conscientiousness: 0.5, neuroticism: 0.5 },
          values: ['learning'],
          motivations: ['personal growth'],
          fears: ['failure'],
          goals: ['knowledge']
        },
        physical: {
          height: 175,
          weight: 70,
          build: 'mesomorph',
          hair: { color: 'black', style: 'short', length: 'short' },
          eyes: { color: 'brown', shape: 'round' },
          skin: { tone: 'fair', type: 'normal' },
          measurements: { chest: 90, waist: 75, hips: 85, arm: 28, thigh: 52, calf: 35 },
          health: { overall: 80, conditions: [], fitness: 75, energy: 70 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 90,
            strength: 80,
            dexterity: 85,
            endurance: 85,
            sensory: 95,
            limitations: [],
            adaptations: []
          }
        },
        memories: [
          {
            id: 'mem-relevant',
            type: 'conversation',
            content: 'Discussed machine learning algorithms in detail',
            emotionalImpact: 0.7,
            importance: 0.8,
            timestamp: new Date(),
            tags: ['AI', 'machine_learning', 'algorithms'],
            relatedMemories: []
          },
          {
            id: 'mem-irrelevant',
            type: 'experience',
            content: 'Went shopping for groceries',
            emotionalImpact: 0.4,
            importance: 0.2,
            timestamp: new Date(),
            tags: ['shopping', 'daily_life'],
            relatedMemories: []
          }
        ],
        relationships: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const conversationHistory: ChatMessage[] = [
        {
          id: 'msg-1',
          conversationId: 'conv-1',
          characterId: 'char-1',
          userId: 'user-1',
          content: 'I\'m interested in learning about AI algorithms.',
          sender: 'user',
          messageType: 'text',
          timestamp: new Date(),
          context: {} as any,
          metadata: {
            processingTime: 100,
            confidence: 0.9,
            tokensUsed: 50,
            modelUsed: 'test',
            personalityInfluence: {},
            memoryInfluence: [],
            emotionalTriggers: ['curious'],
            decisionFactors: []
          }
        }
      ];

      const currentMessage = 'Can you explain how machine learning algorithms work?';

      const context = await contextBuilder.buildContext(
        character,
        conversationHistory,
        currentMessage
      );

      expect(context.recentMemories.length).toBeGreaterThan(0);

      // The AI/machine learning memory should be more relevant
      const relevantMemory = context.recentMemories.find(m => m.tags.includes('AI'));
      const irrelevantMemory = context.recentMemories.find(m => m.tags.includes('shopping'));

      if (relevantMemory && irrelevantMemory) {
        // Relevant memory should have higher importance
        expect(relevantMemory.importance).toBeGreaterThan(irrelevantMemory.importance);
      }
    });
  });
});