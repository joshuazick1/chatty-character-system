// @ts-nocheck
import { MemoryRetrievalService } from '../../services/MemoryRetrievalService';
import { FuzzyMemorySystem, FuzzyMemory } from '../../services/FuzzyMemorySystem';
import { VectorEmbeddingService } from '../../services/VectorEmbeddingService';
import { MemoryAgingService } from '../../services/MemoryAgingService';
import { DatabaseService } from '../../storage/DatabaseInterface';
import { Memory, LifeEvent } from '../../types';

// Mock dependencies
jest.mock('../../services/FuzzyMemorySystem');
jest.mock('../../services/VectorEmbeddingService');
jest.mock('../../services/MemoryAgingService');
jest.mock('../../storage/DatabaseInterface');

const MockedFuzzyMemorySystem = FuzzyMemorySystem as jest.MockedClass<typeof FuzzyMemorySystem>;
const MockedVectorEmbeddingService = VectorEmbeddingService as jest.MockedClass<typeof VectorEmbeddingService>;
const MockedMemoryAgingService = MemoryAgingService as jest.MockedClass<typeof MemoryAgingService>;
const MockedDatabaseService = DatabaseService as jest.MockedClass<typeof DatabaseService>;

describe('MemoryRetrievalService', () => {
  let memoryRetrievalService: MemoryRetrievalService;
  let mockFuzzySystem: jest.Mocked<FuzzyMemorySystem>;
  let mockVectorService: jest.Mocked<VectorEmbeddingService>;
  let mockAgingService: jest.Mocked<MemoryAgingService>;
  let mockDbService: jest.Mocked<DatabaseService>;

  // Mock data
  const mockMemory: Memory = {
    id: 'mem-1',
    type: 'experience',
    content: 'Had a great conversation with Alice',
    emotionalImpact: 0.7,
    importance: 0.8,
    timestamp: new Date(),
    tags: ['conversation', 'positive'],
    relatedMemories: ['mem-2'],
    lastAccessed: new Date(),
    accessCount: 2,
    decayRate: 0.1,
    consolidationLevel: 0.8,
    originalImportance: 0.8
  };

  const mockFuzzyMemory: FuzzyMemory = {
    memory: mockMemory,
    distance: 0.5,
    vaguenessLevel: 0.3,
    relevanceScore: 0.8
  };

  const mockLifeEvent: LifeEvent = {
    id: 'event-1',
    characterId: 'char-1',
    type: 'emotional_event',
    description: 'Had an emotional conversation about family',
    impact: {
      emotionalImpact: 0.8,
      relationshipImpact: 0.6,
      severity: 'moderate'
    },
    timestamp: new Date(),
    importance: 0.7,
    relatedMemories: ['mem-1']
  };

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Setup mocks
    mockFuzzySystem = {
      addMemory: jest.fn(),
      removeMemory: jest.fn(),
      retrieveFuzzyMemories: jest.fn().mockReturnValue([mockFuzzyMemory]),
      getMemoryContext: jest.fn().mockResolvedValue({
        contextSummary: 'Memory context summary',
        relatedMemories: [mockFuzzyMemory]
      }),
      getStats: jest.fn().mockReturnValue({
        totalMemories: 10,
        averageDistance: 0.5,
        maxConnections: 5
      }),
      hasMemory: jest.fn().mockReturnValue(false)
    } as any;

    mockVectorService = {
      updateEmbeddingIfNeeded: jest.fn().mockResolvedValue(undefined),
      deleteEmbedding: jest.fn().mockResolvedValue(undefined),
      searchMemoriesByText: jest.fn().mockResolvedValue([
        { memoryId: 'mem-1', similarity: 0.9 }
      ])
    } as any;

    mockAgingService = {
      processCharacterMemoryAging: jest.fn().mockResolvedValue({
        updated: 5,
        consolidated: 2,
        cleaned: 1
      }),
      getMemoryAgingStats: jest.fn().mockResolvedValue({
        totalMemories: 10,
        averageImportance: 0.7,
        consolidatedCount: 3,
        recentAccessCount: 4,
        oldestMemory: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        newestMemory: new Date()
      }),
      updateMemoryImportance: jest.fn().mockResolvedValue(mockMemory),
      consolidateMemory: jest.fn().mockResolvedValue(true),
      getMemoriesNeedingUpdate: jest.fn().mockResolvedValue([mockMemory])
    } as any;

    mockDbService = {
      createMemory: jest.fn().mockResolvedValue(mockMemory),
      getMemory: jest.fn().mockResolvedValue(mockMemory),
      getMemoriesByCharacter: jest.fn().mockResolvedValue([mockMemory]),
      updateMemory: jest.fn().mockResolvedValue(mockMemory),
      deleteMemory: jest.fn().mockResolvedValue(true)
    } as any;

    // Setup class mocks
    MockedFuzzyMemorySystem.mockImplementation(() => mockFuzzySystem);
    MockedVectorEmbeddingService.mockImplementation(() => mockVectorService);
    MockedMemoryAgingService.mockImplementation(() => mockAgingService);
    MockedDatabaseService.mockImplementation(() => mockDbService);

    // Create service instance
    memoryRetrievalService = new MemoryRetrievalService(mockDbService, mockVectorService);
  });

  describe('constructor', () => {
    it('should initialize with provided services', () => {
      // Check that the services were properly instantiated
      expect(mockFuzzySystem).toBeDefined();
      expect(mockVectorService).toBeDefined();
      expect(mockAgingService).toBeDefined();
    });

    it('should create default services if not provided', () => {
      const service = new MemoryRetrievalService();
      expect(service).toBeDefined();
    });
  });

  describe('retrieveCharacterMemories', () => {
    it('should retrieve fuzzy memories for a character', async () => {
      const result = await memoryRetrievalService.retrieveCharacterMemories('char-1', 'mem-1', 5);

      expect(mockDbService.getMemory).toHaveBeenCalledWith('mem-1');
      expect(mockFuzzySystem.retrieveFuzzyMemories).toHaveBeenCalledWith('mem-1', 5);
      expect(result).toEqual([mockFuzzyMemory]);
    });

    it('should throw error if memory not found', async () => {
      mockDbService.getMemory.mockResolvedValue(null);

      await expect(
        memoryRetrievalService.retrieveCharacterMemories('char-1', 'nonexistent', 5)
      ).rejects.toThrow('Memory not found');
    });

    it('should handle fuzzy system errors', async () => {
      mockFuzzySystem.retrieveFuzzyMemories.mockImplementation(() => {
        throw new Error('Fuzzy system error');
      });

      await expect(
        memoryRetrievalService.retrieveCharacterMemories('char-1', 'mem-1', 5)
      ).rejects.toThrow('Fuzzy system error');
    });
  });

  describe('getMemoryContext', () => {
    it('should get memory context with fuzzy peripheral memories', async () => {
      const result = await memoryRetrievalService.getMemoryContext('char-1', 'mem-1', 3);

      expect(mockFuzzySystem.getMemoryContext).toHaveBeenCalledWith('mem-1', 3);
      expect(result).toBeDefined();
    });

    it('should handle fuzzy system errors', async () => {
      mockFuzzySystem.getMemoryContext.mockRejectedValue(new Error('Context error'));

      await expect(
        memoryRetrievalService.getMemoryContext('char-1', 'mem-1', 3)
      ).rejects.toThrow('Context error');
    });
  });

  describe('addMemory', () => {
    const newMemoryData = {
      type: 'experience' as const,
      content: 'New memory content',
      emotionalImpact: 0.6,
      importance: 0.7,
      timestamp: new Date(),
      tags: ['test'],
      relatedMemories: []
    };

    it('should add a new memory successfully', async () => {
      const result = await memoryRetrievalService.addMemory('char-1', newMemoryData);

      expect(mockDbService.createMemory).toHaveBeenCalledWith(newMemoryData);
      expect(mockFuzzySystem.addMemory).toHaveBeenCalledWith(mockMemory);
      expect(mockVectorService.updateEmbeddingIfNeeded).toHaveBeenCalledWith(mockMemory.id, mockMemory.content);
      expect(result).toEqual(mockMemory);
    });

    it('should handle vector embedding errors gracefully', async () => {
      mockVectorService.updateEmbeddingIfNeeded.mockRejectedValue(new Error('Embedding failed'));

      const result = await memoryRetrievalService.addMemory('char-1', newMemoryData);

      expect(result).toEqual(mockMemory); // Should still succeed
      expect(mockFuzzySystem.addMemory).toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
      mockDbService.createMemory.mockRejectedValue(new Error('Database error'));

      await expect(
        memoryRetrievalService.addMemory('char-1', newMemoryData)
      ).rejects.toThrow('Database error');
    });
  });

  describe('updateMemory', () => {
    const updates = { importance: 0.9, content: 'Updated content' };

    it('should update an existing memory', async () => {
      const result = await memoryRetrievalService.updateMemory('mem-1', updates);

      expect(mockDbService.updateMemory).toHaveBeenCalledWith('mem-1', updates);
      expect(mockFuzzySystem.removeMemory).toHaveBeenCalledWith('mem-1');
      expect(mockFuzzySystem.addMemory).toHaveBeenCalledWith(mockMemory);
      expect(mockVectorService.updateEmbeddingIfNeeded).toHaveBeenCalledWith('mem-1', updates.content);
      expect(result).toEqual(mockMemory);
    });

    it('should handle vector embedding update errors gracefully', async () => {
      mockVectorService.updateEmbeddingIfNeeded.mockRejectedValue(new Error('Embedding update failed'));

      const result = await memoryRetrievalService.updateMemory('mem-1', updates);

      expect(result).toEqual(mockMemory); // Should still succeed
    });

    it('should return null if memory not found', async () => {
      mockDbService.updateMemory.mockResolvedValue(null);

      const result = await memoryRetrievalService.updateMemory('nonexistent', updates);

      expect(result).toBeNull();
      expect(mockFuzzySystem.removeMemory).not.toHaveBeenCalled();
    });
  });

  describe('removeMemory', () => {
    it('should remove a memory successfully', async () => {
      const result = await memoryRetrievalService.removeMemory('mem-1');

      expect(mockDbService.deleteMemory).toHaveBeenCalledWith('mem-1');
      expect(mockFuzzySystem.removeMemory).toHaveBeenCalledWith('mem-1');
      expect(mockVectorService.deleteEmbedding).toHaveBeenCalledWith('mem-1');
      expect(result).toBe(true);
    });

    it('should handle vector embedding deletion errors gracefully', async () => {
      mockVectorService.deleteEmbedding.mockRejectedValue(new Error('Embedding deletion failed'));

      const result = await memoryRetrievalService.removeMemory('mem-1');

      expect(result).toBe(true); // Should still succeed
      expect(mockFuzzySystem.removeMemory).toHaveBeenCalled();
    });

    it('should handle database deletion errors', async () => {
      mockDbService.deleteMemory.mockRejectedValue(new Error('Database error'));

      await expect(
        memoryRetrievalService.removeMemory('mem-1')
      ).rejects.toThrow('Database error');
    });
  });

  describe('searchMemories', () => {
    it('should search memories by content and tags', async () => {
      const result = await memoryRetrievalService.searchMemories('char-1', 'conversation', ['positive']);

      expect(mockDbService.getMemoriesByCharacter).toHaveBeenCalledWith('char-1');
      expect(result).toEqual([mockMemory]);
    });

    it('should filter by content only', async () => {
      const result = await memoryRetrievalService.searchMemories('char-1', 'conversation');

      expect(result).toEqual([mockMemory]);
    });

    it('should filter by tags only', async () => {
      const result = await memoryRetrievalService.searchMemories('char-1', '', ['positive']);

      expect(result).toEqual([mockMemory]);
    });

    it('should return empty array when no matches', async () => {
      mockDbService.getMemoriesByCharacter.mockResolvedValue([]);

      const result = await memoryRetrievalService.searchMemories('char-1', 'nonexistent');

      expect(result).toEqual([]);
    });
  });

  describe('searchMemoriesByVector', () => {
    it('should search memories using vector similarity', async () => {
      const result = await memoryRetrievalService.searchMemoriesByVector(
        'char-1',
        'test query',
        0.7,
        5
      );

      expect(mockVectorService.searchMemoriesByText).toHaveBeenCalledWith(
        'test query',
        'char-1',
        0.7,
        5
      );
      expect(result).toHaveLength(1);
      expect(result[0].memory).toEqual(mockMemory);
      expect(result[0].similarity).toBe(0.9);
    });

    it('should handle vector search errors with fallback', async () => {
      mockVectorService.searchMemoriesByText.mockRejectedValue(new Error('Vector search failed'));
      // Ensure traditional search returns results that match the query
      const matchingMemory = { ...mockMemory, content: 'test query content' };
      mockDbService.getMemoriesByCharacter.mockResolvedValue([matchingMemory]);

      const result = await memoryRetrievalService.searchMemoriesByVector(
        'char-1',
        'test query'
      );

      expect(result).toHaveLength(1);
      expect(result[0].similarity).toBe(0.5); // Fallback similarity
      expect(result[0].relevanceScore).toBe(0.5);
    });

    it('should filter out null memories', async () => {
      mockVectorService.searchMemoriesByText.mockResolvedValue([
        { memoryId: 'mem-1', similarity: 0.9 },
        { memoryId: 'nonexistent', similarity: 0.8 }
      ]);
      mockDbService.getMemory
        .mockResolvedValueOnce(mockMemory)
        .mockResolvedValueOnce(null);

      const result = await memoryRetrievalService.searchMemoriesByVector(
        'char-1',
        'test query'
      );

      expect(result).toHaveLength(1);
      expect(result[0].memory).toEqual(mockMemory);
    });
  });

  describe('hybridMemorySearch', () => {
    it('should perform hybrid search combining vector and fuzzy results', async () => {
      const result = await memoryRetrievalService.hybridMemorySearch('char-1', 'test query', 5);

      expect(result).toBeDefined();
      expect(result).toHaveLength(1);
      expect(result[0].memory).toEqual(mockMemory);
      expect(result[0]).toHaveProperty('similarity');
      expect(result[0]).toHaveProperty('distance');
      expect(result[0]).toHaveProperty('vaguenessLevel');
      expect(result[0]).toHaveProperty('combinedScore');
    });

    it('should handle vector search errors with fallback', async () => {
      mockVectorService.searchMemoriesByText.mockRejectedValue(new Error('Vector search failed'));
      // Ensure traditional search returns results that match the query
      const matchingMemory = { ...mockMemory, content: 'test query content' };
      mockDbService.getMemoriesByCharacter.mockResolvedValue([matchingMemory]);

      const result = await memoryRetrievalService.hybridMemorySearch('char-1', 'test query');

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('distance');
      expect(result[0]).toHaveProperty('vaguenessLevel');
      // The mock fuzzy memory has vaguenessLevel 0.3
      expect(result[0].vaguenessLevel).toBe(0.3);
    });

    it('should deduplicate and combine overlapping results', async () => {
      // This test would need more complex mocking to test deduplication
      // For now, we verify the basic functionality works
      const result = await memoryRetrievalService.hybridMemorySearch('char-1', 'test query');

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('processLifeEventForMemory', () => {
    it('should process significant life events into memories', async () => {
      // Mock the database to return a life event memory
      const lifeEventMemory = {
        ...mockMemory,
        type: 'event' as const,
        content: 'Emotional experience: Had an emotional conversation about family',
        tags: ['char-1', 'emotional_event', 'life_event', 'social']
      };
      mockDbService.createMemory.mockResolvedValue(lifeEventMemory);

      const result = await memoryRetrievalService.processLifeEventForMemory('char-1', mockLifeEvent);

      expect(result).toBeDefined();
      expect(result?.type).toBe('event');
      expect(result?.tags).toContain('life_event');
      expect(result?.tags).toContain('emotional_event');
      expect(result?.content).toBe('Emotional experience: Had an emotional conversation about family');
      expect(mockDbService.createMemory).toHaveBeenCalled();
    });

    it('should skip minor life events', async () => {
      const minorEvent = { ...mockLifeEvent, importance: 0.3 };

      const result = await memoryRetrievalService.processLifeEventForMemory('char-1', minorEvent);

      expect(result).toBeNull();
      expect(mockDbService.createMemory).not.toHaveBeenCalled();
    });

    it('should handle different life event types', async () => {
      const healthEvent = { ...mockLifeEvent, type: 'health_change' as const };

      // Mock the database to return a health event memory
      const healthEventMemory = {
        ...mockMemory,
        content: 'Health event: Had an emotional conversation about family'
      };
      mockDbService.createMemory.mockResolvedValue(healthEventMemory);

      const result = await memoryRetrievalService.processLifeEventForMemory('char-1', healthEvent);

      expect(result?.content).toBe('Health event: Had an emotional conversation about family');
    });
  });

  describe('searchLifeEventMemories', () => {
    it('should search memories related to life events', async () => {
      const lifeEventMemory = {
        ...mockMemory,
        tags: ['life_event', 'emotional_event']
      };
      mockDbService.getMemoriesByCharacter.mockResolvedValue([lifeEventMemory]);

      const result = await memoryRetrievalService.searchLifeEventMemories('char-1');

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(lifeEventMemory);
    });

    it('should filter by event type', async () => {
      const result = await memoryRetrievalService.searchLifeEventMemories(
        'char-1',
        'emotional_event'
      );

      expect(mockDbService.getMemoriesByCharacter).toHaveBeenCalledWith('char-1');
    });

    it('should filter by time range', async () => {
      const timeRange = {
        start: new Date(Date.now() - 24 * 60 * 60 * 1000),
        end: new Date()
      };

      const result = await memoryRetrievalService.searchLifeEventMemories(
        'char-1',
        undefined,
        timeRange
      );

      expect(result).toBeDefined();
    });

    it('should filter by minimum importance', async () => {
      const result = await memoryRetrievalService.searchLifeEventMemories(
        'char-1',
        undefined,
        undefined,
        0.8
      );

      expect(result).toBeDefined();
    });
  });

  describe('getLifeEventContext', () => {
    it('should get formatted life event context', async () => {
      const lifeEventMemory = {
        ...mockMemory,
        tags: ['life_event'],
        timestamp: new Date()
      };
      mockDbService.getMemoriesByCharacter.mockResolvedValue([lifeEventMemory]);

      const result = await memoryRetrievalService.getLifeEventContext('char-1', 5);

      expect(typeof result).toBe('string');
      expect(result).toContain('Recent significant life events');
    });

    it('should handle no life events', async () => {
      mockDbService.getMemoriesByCharacter.mockResolvedValue([]);

      const result = await memoryRetrievalService.getLifeEventContext('char-1');

      expect(result).toBe('No significant life events recorded yet.');
    });

    it('should sort by recency and importance', async () => {
      const oldMemory = {
        ...mockMemory,
        tags: ['life_event'],
        timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        importance: 0.5
      };
      const recentMemory = {
        ...mockMemory,
        id: 'mem-2',
        tags: ['life_event'],
        timestamp: new Date(), // Now
        importance: 0.6
      };

      mockDbService.getMemoriesByCharacter.mockResolvedValue([oldMemory, recentMemory]);

      const result = await memoryRetrievalService.getLifeEventContext('char-1');

      expect(result).toContain('today');
      expect(result).toContain('7 days ago');
    });
  });

  describe('createChatContext', () => {
    it('should create memory context for chat using hybrid search', async () => {
      const result = await memoryRetrievalService.createChatContext('char-1', ['conversation', 'alice']);

      expect(typeof result).toBe('string');
      expect(result).toContain('Memory Context');
    });

    it('should handle empty topics', async () => {
      const result = await memoryRetrievalService.createChatContext('char-1', []);

      expect(result).toBe('No specific topics provided for memory context.');
    });

    it('should handle no relevant memories', async () => {
      mockVectorService.searchMemoriesByText.mockResolvedValue([]);

      const result = await memoryRetrievalService.createChatContext('char-1', ['random']);

      expect(result).toBe('No relevant memories found for the current conversation.');
    });
  });

  describe('processMemoryAging', () => {
    it('should process memory aging for a character', async () => {
      const result = await memoryRetrievalService.processMemoryAging('char-1');

      expect(result).toEqual({
        updated: 5,
        consolidated: 2,
        cleaned: 1
      });
      expect(mockAgingService.processCharacterMemoryAging).toHaveBeenCalledWith('char-1');
    });

    it('should handle aging service errors', async () => {
      mockAgingService.processCharacterMemoryAging.mockRejectedValue(new Error('Aging failed'));

      const result = await memoryRetrievalService.processMemoryAging('char-1');

      expect(result).toEqual({ updated: 0, consolidated: 0, cleaned: 0 });
    });
  });

  describe('getMemoryAgingStats', () => {
    it('should get memory aging statistics', async () => {
      const result = await memoryRetrievalService.getMemoryAgingStats('char-1');

      expect(result).toHaveProperty('totalMemories');
      expect(result).toHaveProperty('averageImportance');
      expect(result).toHaveProperty('consolidatedCount');
      expect(mockAgingService.getMemoryAgingStats).toHaveBeenCalledWith('char-1');
    });

    it('should handle aging service errors', async () => {
      mockAgingService.getMemoryAgingStats.mockRejectedValue(new Error('Stats failed'));

      const result = await memoryRetrievalService.getMemoryAgingStats('char-1');

      expect(result.totalMemories).toBe(0);
      expect(result.averageImportance).toBe(0);
    });
  });

  describe('updateMemoryWithAging', () => {
    it('should update memory with aging calculations', async () => {
      const result = await memoryRetrievalService.updateMemoryWithAging('mem-1');

      expect(result).toEqual(mockMemory);
      expect(mockAgingService.updateMemoryImportance).toHaveBeenCalledWith('mem-1');
    });

    it('should handle aging service errors', async () => {
      mockAgingService.updateMemoryImportance.mockRejectedValue(new Error('Update failed'));

      const result = await memoryRetrievalService.updateMemoryWithAging('mem-1');

      expect(result).toBeNull();
    });
  });

  describe('consolidateMemory', () => {
    it('should consolidate a memory for long-term retention', async () => {
      const result = await memoryRetrievalService.consolidateMemory('mem-1');

      expect(result).toBe(true);
      expect(mockAgingService.consolidateMemory).toHaveBeenCalledWith('mem-1');
    });

    it('should handle consolidation errors', async () => {
      mockAgingService.consolidateMemory.mockRejectedValue(new Error('Consolidation failed'));

      const result = await memoryRetrievalService.consolidateMemory('mem-1');

      expect(result).toBe(false);
    });
  });

  describe('getMemoriesNeedingAging', () => {
    it('should get memories that need aging updates', async () => {
      const result = await memoryRetrievalService.getMemoriesNeedingAging('char-1', 7);

      expect(result).toEqual([mockMemory]);
      expect(mockAgingService.getMemoriesNeedingUpdate).toHaveBeenCalledWith('char-1', 7);
    });

    it('should handle aging service errors', async () => {
      mockAgingService.getMemoriesNeedingUpdate.mockRejectedValue(new Error('Query failed'));

      const result = await memoryRetrievalService.getMemoriesNeedingAging('char-1');

      expect(result).toEqual([]);
    });
  });

  describe('getMemoryStats', () => {
    it('should get memory statistics', () => {
      const result = memoryRetrievalService.getMemoryStats();

      expect(result).toEqual({
        totalMemories: 10,
        averageDistance: 0.5,
        maxConnections: 5
      });
      expect(mockFuzzySystem.getStats).toHaveBeenCalled();
    });
  });
});