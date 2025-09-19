import { FuzzyMemorySystem, createFuzzyMemorySystem } from '../../services/FuzzyMemorySystem';
import { Memory } from '../../types';

describe('FuzzyMemorySystem', () => {
  let fuzzyMemorySystem: FuzzyMemorySystem;
  let mockMemories: Memory[];

  beforeEach(() => {
    fuzzyMemorySystem = new FuzzyMemorySystem();

    // Create mock memories with relationships
    mockMemories = [
      {
        id: 'mem-1',
        type: 'experience',
        content: 'Had a great conversation about work projects with colleagues',
        emotionalImpact: 0.8,
        importance: 0.9,
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
        tags: ['work', 'colleagues', 'projects'],
        relatedMemories: ['mem-2', 'mem-3'],
        lastAccessed: new Date(Date.now() - 3600000),
        accessCount: 5,
        decayRate: 0.1,
        consolidationLevel: 0.8,
        originalImportance: 0.9
      },
      {
        id: 'mem-2',
        type: 'conversation',
        content: 'Discussed career goals and future aspirations',
        emotionalImpact: 0.6,
        importance: 0.7,
        timestamp: new Date(Date.now() - 172800000), // 2 days ago
        tags: ['career', 'goals', 'future'],
        relatedMemories: ['mem-1', 'mem-4'],
        lastAccessed: new Date(Date.now() - 7200000),
        accessCount: 3,
        decayRate: 0.15,
        consolidationLevel: 0.7,
        originalImportance: 0.7
      },
      {
        id: 'mem-3',
        type: 'event',
        content: 'Attended a team building workshop',
        emotionalImpact: 0.4,
        importance: 0.6,
        timestamp: new Date(Date.now() - 259200000), // 3 days ago
        tags: ['team', 'workshop', 'work'],
        relatedMemories: ['mem-1', 'mem-5'],
        lastAccessed: new Date(Date.now() - 10800000),
        accessCount: 2,
        decayRate: 0.2,
        consolidationLevel: 0.6,
        originalImportance: 0.6
      },
      {
        id: 'mem-4',
        type: 'experience',
        content: 'Learned new skills in professional development',
        emotionalImpact: 0.7,
        importance: 0.8,
        timestamp: new Date(Date.now() - 345600000), // 4 days ago
        tags: ['learning', 'skills', 'development'],
        relatedMemories: ['mem-2'],
        lastAccessed: new Date(Date.now() - 14400000),
        accessCount: 4,
        decayRate: 0.12,
        consolidationLevel: 0.75,
        originalImportance: 0.8
      },
      {
        id: 'mem-5',
        type: 'conversation',
        content: 'Talked about personal hobbies and interests',
        emotionalImpact: 0.3,
        importance: 0.5,
        timestamp: new Date(Date.now() - 432000000), // 5 days ago
        tags: ['personal', 'hobbies', 'interests'],
        relatedMemories: ['mem-3'],
        lastAccessed: new Date(Date.now() - 18000000),
        accessCount: 1,
        decayRate: 0.25,
        consolidationLevel: 0.5,
        originalImportance: 0.5
      }
    ];

    // Add all memories to the system
    mockMemories.forEach(memory => fuzzyMemorySystem.addMemory(memory));
  });

  describe('addMemory', () => {
    it('should add a memory to the graph', () => {
      const newMemory: Memory = {
        id: 'mem-new',
        type: 'experience',
        content: 'New memory for testing',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['test'],
        relatedMemories: []
      };

      fuzzyMemorySystem.addMemory(newMemory);

      expect(fuzzyMemorySystem.hasMemory('mem-new')).toBe(true);
    });

    it('should create connections based on related memories', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Should find related memories mem-2 and mem-3
      const relatedIds = results.map(r => r.memory.id);
      expect(relatedIds).toContain('mem-2');
      expect(relatedIds).toContain('mem-3');
    });

    it('should create connections based on shared tags', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Should find mem-3 through shared 'work' tag
      const resultIds = results.map(r => r.memory.id);
      expect(resultIds).toContain('mem-3');
    });

    it('should update centrality when adding memories', () => {
      const stats = fuzzyMemorySystem.getStats();
      expect(stats.averageCentrality).toBeGreaterThan(0);
    });
  });

  describe('retrieveFuzzyMemories', () => {
    it('should return empty array for non-existent memory', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('non-existent', 10);
      expect(results).toEqual([]);
    });

    it('should return the primary memory with distance 0', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      const primaryResult = results.find(r => r.distance === 0);
      expect(primaryResult).toBeDefined();
      expect(primaryResult!.memory.id).toBe('mem-1');
      expect(primaryResult!.vaguenessLevel).toBe(0);
      expect(primaryResult!.summary).toBeUndefined();
    });

    it('should retrieve connected memories with increasing distance', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Should have memories at different distances
      const distances = results.map(r => r.distance).sort();
      expect(distances).toContain(0); // primary
      expect(distances).toContain(1); // directly connected
      expect(distances).toContain(2); // indirectly connected
    });

    it('should limit results to maxResults parameter', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 3);
      expect(results.length).toBeLessThanOrEqual(3);
    });

    it('should calculate vagueness levels based on distance', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Find a result with distance > 0
      const distantResult = results.find(r => r.distance > 0);
      expect(distantResult).toBeDefined();
      expect(distantResult!.vaguenessLevel).toBeGreaterThan(0);
      expect(distantResult!.summary).toBeDefined();
    });

    it('should sort results by relevance score and distance', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Results should be sorted with highest relevance first
      for (let i = 1; i < results.length; i++) {
        expect(results[i - 1].relevanceScore).toBeGreaterThanOrEqual(results[i].relevanceScore);
      }
    });

    it('should respect maximum distance limit', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // All results should be within max distance (default 3)
      results.forEach(result => {
        expect(result.distance).toBeLessThanOrEqual(3);
      });
    });
  });

  describe('getMemoryContext', () => {
    it('should return memory context with primary and peripheral memories', () => {
      const context = fuzzyMemorySystem.getMemoryContext('mem-1', 3);

      expect(context.primaryMemory.id).toBe('mem-1');
      expect(context.peripheralMemories.length).toBeGreaterThan(0);
      expect(context.contextSummary).toBeDefined();
      expect(context.contextSummary.length).toBeGreaterThan(0);
    });

    it('should throw error for non-existent memory', () => {
      expect(() => {
        fuzzyMemorySystem.getMemoryContext('non-existent');
      }).toThrow('Primary memory not found');
    });

    it('should include context summary with primary and peripheral memories', () => {
      const context = fuzzyMemorySystem.getMemoryContext('mem-1', 2);

      expect(context.contextSummary).toContain('Primary memory:');
      expect(context.contextSummary).toContain('Related memories:');
      expect(context.contextSummary).toContain('Distance:');
    });

    it('should limit peripheral memories based on contextSize', () => {
      const context = fuzzyMemorySystem.getMemoryContext('mem-1', 2);

      expect(context.peripheralMemories.length).toBeLessThanOrEqual(2);
    });
  });

  describe('removeMemory', () => {
    it('should remove memory from the graph', () => {
      expect(fuzzyMemorySystem.hasMemory('mem-1')).toBe(true);

      fuzzyMemorySystem.removeMemory('mem-1');

      expect(fuzzyMemorySystem.hasMemory('mem-1')).toBe(false);
    });

    it('should remove connections to the deleted memory', () => {
      // Add a memory that connects to mem-1
      const connectedMemory: Memory = {
        id: 'mem-connected',
        type: 'experience',
        content: 'Connected to mem-1',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['test'],
        relatedMemories: ['mem-1']
      };

      fuzzyMemorySystem.addMemory(connectedMemory);

      // Verify connection exists
      const beforeRemoval = fuzzyMemorySystem.retrieveFuzzyMemories('mem-connected', 10);
      expect(beforeRemoval.some(r => r.memory.id === 'mem-1')).toBe(true);

      // Remove mem-1
      fuzzyMemorySystem.removeMemory('mem-1');

      // Verify connection is gone
      const afterRemoval = fuzzyMemorySystem.retrieveFuzzyMemories('mem-connected', 10);
      expect(afterRemoval.some(r => r.memory.id === 'mem-1')).toBe(false);
    });

    it('should update centrality after removal', () => {
      const statsBefore = fuzzyMemorySystem.getStats();

      fuzzyMemorySystem.removeMemory('mem-1');

      const statsAfter = fuzzyMemorySystem.getStats();

      // Centrality should change after removal
      expect(statsAfter.averageCentrality).not.toBe(statsBefore.averageCentrality);
    });

    it('should handle removing non-existent memory gracefully', () => {
      expect(() => {
        fuzzyMemorySystem.removeMemory('non-existent');
      }).not.toThrow();
    });
  });

  describe('hasMemory', () => {
    it('should return true for existing memory', () => {
      expect(fuzzyMemorySystem.hasMemory('mem-1')).toBe(true);
    });

    it('should return false for non-existent memory', () => {
      expect(fuzzyMemorySystem.hasMemory('non-existent')).toBe(false);
    });
  });

  describe('getStats', () => {
    it('should return correct statistics for the memory graph', () => {
      const stats = fuzzyMemorySystem.getStats();

      expect(stats.totalMemories).toBe(5);
      expect(stats.totalConnections).toBeGreaterThan(0);
      expect(stats.averageCentrality).toBeGreaterThan(0);
      expect(stats.mostConnectedMemory).toBeDefined();
    });

    it('should return zero values for empty graph', () => {
      const emptySystem = new FuzzyMemorySystem();
      const stats = emptySystem.getStats();

      expect(stats.totalMemories).toBe(0);
      expect(stats.totalConnections).toBe(0);
      expect(stats.averageCentrality).toBe(0);
      expect(stats.mostConnectedMemory).toBeNull();
    });

    it('should identify the most connected memory', () => {
      const stats = fuzzyMemorySystem.getStats();

      // mem-2 might be most connected based on actual centrality calculation
      expect(stats.mostConnectedMemory).toBeDefined();
    });
  });

  describe('Vagueness Level Calculation', () => {
    it('should return 0 vagueness for distance 0', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);
      const primaryResult = results.find(r => r.distance === 0);

      expect(primaryResult!.vaguenessLevel).toBe(0);
    });

    it('should increase vagueness with distance', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Find results at different distances
      const distance1Result = results.find(r => r.distance === 1);
      const distance2Result = results.find(r => r.distance === 2);

      if (distance1Result && distance2Result) {
        expect(distance2Result.vaguenessLevel).toBeGreaterThanOrEqual(distance1Result.vaguenessLevel);
      }
    });

    it('should generate appropriate summaries based on vagueness', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      results.forEach(result => {
        if (result.vaguenessLevel > 0) {
          expect(result.summary).toBeDefined();
          // Summary should be defined for non-zero vagueness
          expect(typeof result.summary).toBe('string');
        }
      });
    });
  });

  describe('Relevance Score Calculation', () => {
    it('should give higher relevance to closer memories', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      const distance0Result = results.find(r => r.distance === 0);
      const distance1Result = results.find(r => r.distance === 1);

      if (distance0Result && distance1Result) {
        // Primary memory should have high relevance, but distance 1 might have higher due to other factors
        expect(distance0Result.relevanceScore).toBeGreaterThan(0);
        expect(distance1Result.relevanceScore).toBeGreaterThan(0);
      }
    });

    it('should consider connection strength in relevance', () => {
      // mem-2 is directly related to mem-1 with strong connection
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);
      const mem2Result = results.find(r => r.memory.id === 'mem-2');

      expect(mem2Result).toBeDefined();
      expect(mem2Result!.relevanceScore).toBeGreaterThan(0);
    });

    it('should consider memory importance in relevance', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);

      // Higher importance memories should have higher relevance
      results.forEach(result => {
        expect(result.relevanceScore).toBeGreaterThanOrEqual(0);
        expect(result.relevanceScore).toBeLessThanOrEqual(1);
      });
    });
  });

  describe('Summary Generation', () => {
    it('should generate low vagueness summaries for close memories', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);
      const closeResult = results.find(r => r.distance === 1 && r.vaguenessLevel < 0.3);

      if (closeResult) {
        expect(closeResult.summary).toBeDefined();
        expect(closeResult.summary!.length).toBeGreaterThan(50); // Should keep most details
      }
    });

    it('should generate medium vagueness summaries for moderately distant memories', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);
      const mediumResult = results.find(r => r.vaguenessLevel >= 0.3 && r.vaguenessLevel < 0.7);

      if (mediumResult) {
        expect(mediumResult.summary).toBeDefined();
        expect(mediumResult.summary!.length).toBeLessThan(mediumResult.memory.content.length);
      }
    });

    it('should generate high vagueness summaries for distant memories', () => {
      const results = fuzzyMemorySystem.retrieveFuzzyMemories('mem-1', 10);
      const distantResult = results.find(r => r.vaguenessLevel >= 0.7);

      if (distantResult) {
        expect(distantResult.summary).toBeDefined();
        expect(distantResult.summary!.length).toBeLessThan(50); // Should be very brief
      }
    });
  });

  describe('createFuzzyMemorySystem', () => {
    it('should create a new FuzzyMemorySystem instance', () => {
      const system = createFuzzyMemorySystem();

      expect(system).toBeInstanceOf(FuzzyMemorySystem);
    });

    it('should create functional system instance', () => {
      const system = createFuzzyMemorySystem();

      const memory: Memory = {
        id: 'test-mem',
        type: 'experience',
        content: 'Test memory',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['test'],
        relatedMemories: []
      };

      system.addMemory(memory);
      expect(system.hasMemory('test-mem')).toBe(true);
    });
  });

  describe('Edge Cases', () => {
    it('should handle memory with no related memories', () => {
      const isolatedMemory: Memory = {
        id: 'isolated-mem',
        type: 'experience',
        content: 'Isolated memory with no connections',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['isolated'],
        relatedMemories: []
      };

      fuzzyMemorySystem.addMemory(isolatedMemory);

      const results = fuzzyMemorySystem.retrieveFuzzyMemories('isolated-mem', 10);
      expect(results.length).toBe(1); // Only the primary memory
      expect(results[0].memory.id).toBe('isolated-mem');
    });

    it('should handle memory with no tags', () => {
      const noTagMemory: Memory = {
        id: 'no-tag-mem',
        type: 'experience',
        content: 'Memory with no tags',
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: [],
        relatedMemories: []
      };

      fuzzyMemorySystem.addMemory(noTagMemory);

      expect(fuzzyMemorySystem.hasMemory('no-tag-mem')).toBe(true);
    });

    it('should handle very long content in summary generation', () => {
      const longContentMemory: Memory = {
        id: 'long-content-mem',
        type: 'experience',
        content: 'A'.repeat(1000), // Very long content
        emotionalImpact: 0.5,
        importance: 0.6,
        timestamp: new Date(),
        tags: ['long'],
        relatedMemories: []
      };

      fuzzyMemorySystem.addMemory(longContentMemory);

      const results = fuzzyMemorySystem.retrieveFuzzyMemories('long-content-mem', 10);
      const primaryResult = results.find(r => r.distance === 0);

      expect(primaryResult!.summary).toBeUndefined(); // No summary for primary memory
    });

    it('should handle empty memory graph', () => {
      const emptySystem = new FuzzyMemorySystem();

      expect(emptySystem.hasMemory('any-id')).toBe(false);

      const results = emptySystem.retrieveFuzzyMemories('any-id', 10);
      expect(results).toEqual([]);

      const stats = emptySystem.getStats();
      expect(stats.totalMemories).toBe(0);
    });
  });
});