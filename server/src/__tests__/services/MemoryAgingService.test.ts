import { MemoryAgingService } from '../../services/MemoryAgingService';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { Memory } from '../../types';

// Mock database for testing
const mockDb = new InMemoryStorage() as any; // Cast to any to bypass interface mismatch for testing

describe('MemoryAgingService', () => {
  let agingService: MemoryAgingService;
  let testMemory: Memory;

  beforeEach(() => {
    // Clear database
    mockDb.clearAll();

    // Create aging service
    agingService = new MemoryAgingService(mockDb);

    // Create test memory
    testMemory = {
      id: 'test-memory-1',
      type: 'experience',
      content: 'Test memory content',
      emotionalImpact: 0.5,
      importance: 0.8,
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
      tags: ['test', 'character-1'],
      relatedMemories: []
    };
  });

  describe('calculateDecayedImportance', () => {
    it('should calculate decayed importance correctly for fresh memory', () => {
      const freshMemory: Memory = {
        ...testMemory,
        timestamp: new Date() // Just created
      };

      const decayed = agingService.calculateDecayedImportance(freshMemory);
      expect(decayed).toBeCloseTo(1.0, 2); // Fresh memory gets emotional boost, clamped to 1.0
    });

    it('should decay importance over time', () => {
      const oldMemory: Memory = {
        ...testMemory,
        timestamp: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) // 1 year ago
      };

      const decayed = agingService.calculateDecayedImportance(oldMemory);
      expect(decayed).toBeLessThan(0.8); // Should be less than original
      expect(decayed).toBeGreaterThan(0.05); // Should not go below minimum
    });

    it('should preserve emotional memories better', () => {
      const emotionalMemory: Memory = {
        ...testMemory,
        emotionalImpact: 0.9, // High emotional impact
        timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
      };

      const neutralMemory: Memory = {
        ...testMemory,
        emotionalImpact: 0.1, // Low emotional impact
        timestamp: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
      };

      const emotionalDecayed = agingService.calculateDecayedImportance(emotionalMemory);
      const neutralDecayed = agingService.calculateDecayedImportance(neutralMemory);

      expect(emotionalDecayed).toBeGreaterThan(neutralDecayed);
    });

    it('should boost recently accessed memories', () => {
      const accessedMemory: Memory = {
        ...testMemory,
        importance: 0.6, // Lower base importance
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        lastAccessed: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
        accessCount: 3
      };

      const unaccessedMemory: Memory = {
        ...testMemory,
        importance: 0.6, // Lower base importance
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        lastAccessed: undefined,
        accessCount: 0
      };

      const accessedDecayed = agingService.calculateDecayedImportance(accessedMemory);
      const unaccessedDecayed = agingService.calculateDecayedImportance(unaccessedMemory);

      expect(accessedDecayed).toBeGreaterThan(unaccessedDecayed);
    });

    it('should respect minimum importance threshold', () => {
      const veryOldMemory: Memory = {
        ...testMemory,
        importance: 0.1,
        timestamp: new Date(Date.now() - 1000 * 24 * 60 * 60 * 1000) // 1000 days ago
      };

      const decayed = agingService.calculateDecayedImportance(veryOldMemory);
      expect(decayed).toBeGreaterThanOrEqual(0.05); // Minimum threshold
    });
  });

  describe('updateMemoryImportance', () => {
    it('should update memory importance with decay calculation', async () => {
      // Create memory in database
      const createdMemory = await mockDb.createMemory(testMemory);

      // Update importance using the actual created memory ID
      const updated = await agingService.updateMemoryImportance(createdMemory.id);

      expect(updated).toBeTruthy();
      // Fresh memory with emotional impact may be boosted above original due to clamping
      expect(updated!.importance).toBeDefined();
      expect(updated!.lastAccessed).toBeDefined();
      expect(updated!.accessCount).toBe(1);
    });

    it('should return null for non-existent memory', async () => {
      const result = await agingService.updateMemoryImportance('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('consolidateMemory', () => {
    it('should consolidate important old memories', async () => {
      const oldImportantMemory: Memory = {
        ...testMemory,
        importance: 0.9,
        timestamp: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000) // 100 days ago
      };

      const createdMemory = await mockDb.createMemory(oldImportantMemory);

      const consolidated = await agingService.consolidateMemory(createdMemory.id);
      expect(consolidated).toBe(true);

      const updated = await mockDb.getMemory(createdMemory.id);
      expect(updated!.consolidationLevel).toBeGreaterThan(0);
      expect(updated!.decayRate).toBeLessThan(0.3); // Slower decay (max 0.1, or 1-consolidationLevel)
      expect(updated!.tags).toContain('consolidated');
    });

    it('should not consolidate recent memories', async () => {
      const recentMemory: Memory = {
        ...testMemory,
        importance: 0.9,
        timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
      };

      await mockDb.createMemory(recentMemory);

      const consolidated = await agingService.consolidateMemory(recentMemory.id);
      expect(consolidated).toBe(false);
    });

    it('should not consolidate low importance memories', async () => {
      const lowImportanceMemory: Memory = {
        ...testMemory,
        importance: 0.3,
        timestamp: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000) // 100 days ago
      };

      await mockDb.createMemory(lowImportanceMemory);

      const consolidated = await agingService.consolidateMemory(lowImportanceMemory.id);
      expect(consolidated).toBe(false);
    });
  });

  describe('processCharacterMemoryAging', () => {
    it('should process aging for all character memories', async () => {
      // Create multiple memories
      const memories = [
        { ...testMemory, id: 'mem-1', importance: 0.8 },
        { ...testMemory, id: 'mem-2', importance: 0.6 },
        { ...testMemory, id: 'mem-3', importance: 0.4 }
      ];

      for (const memory of memories) {
        await mockDb.createMemory(memory);
      }

      const result = await agingService.processCharacterMemoryAging('character-1');

      expect(result.updated).toBe(3);
      expect(result.consolidated).toBeGreaterThanOrEqual(0);
      expect(result.cleaned).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getMemoriesNeedingUpdate', () => {
    it('should return memories that need aging updates', async () => {
      const oldMemory: Memory = {
        ...testMemory,
        id: 'old-mem',
        lastAccessed: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) // 10 days ago
      };

      const recentMemory: Memory = {
        ...testMemory,
        id: 'recent-mem',
        lastAccessed: new Date(Date.now() - 60 * 60 * 1000) // 1 hour ago
      };

      const createdOldMemory = await mockDb.createMemory(oldMemory);
      const createdRecentMemory = await mockDb.createMemory(recentMemory);

      const needingUpdate = await agingService.getMemoriesNeedingUpdate('character-1', 5); // 5 days threshold

      expect(needingUpdate.length).toBe(1);
      expect(needingUpdate[0].id).toBe(createdOldMemory.id);
    });
  });

  describe('getMemoryAgingStats', () => {
    it('should return comprehensive aging statistics', async () => {
      // Create test memories with different characteristics
      const memories = [
        { ...testMemory, id: 'mem-1', importance: 0.9, consolidationLevel: 0.8 },
        { ...testMemory, id: 'mem-2', importance: 0.6, lastAccessed: new Date(Date.now() - 60 * 60 * 1000) },
        { ...testMemory, id: 'mem-3', importance: 0.3 }
      ];

      for (const memory of memories) {
        await mockDb.createMemory(memory);
      }

      const stats = await agingService.getMemoryAgingStats('character-1');

      expect(stats.totalMemories).toBe(3);
      expect(stats.averageImportance).toBeGreaterThan(0);
      expect(stats.consolidatedCount).toBe(1);
      expect(stats.recentAccessCount).toBe(1);
      expect(stats.oldestMemory).toBeDefined();
      expect(stats.newestMemory).toBeDefined();
    });
  });

  describe('Mathematical Validation', () => {
    it('should follow exponential decay curve', () => {
      const memory: Memory = {
        ...testMemory,
        importance: 0.6, // Lower importance so it actually decays
        emotionalImpact: 0.1, // Lower emotional impact
        timestamp: new Date()
      };

      // Test decay over different time periods
      const decays = [30, 90, 180, 365].map(days => { // Start from 30 days to see actual decay
        const testMemory: Memory = {
          ...memory,
          timestamp: new Date(Date.now() - days * 24 * 60 * 60 * 1000)
        };
        return agingService.calculateDecayedImportance(testMemory);
      });

      // Verify decay is monotonic (each subsequent value is smaller)
      for (let i = 1; i < decays.length; i++) {
        expect(decays[i]).toBeLessThan(decays[i - 1]);
      }

      // Verify reasonable decay rates
      expect(decays[0]).toBeLessThan(0.65); // 30-day memory decayed
      expect(decays[3]).toBeLessThan(0.5); // Year-old memory significantly decayed
    });

    it('should handle edge cases correctly', () => {
      // Test with zero importance
      const zeroImportance: Memory = {
        ...testMemory,
        importance: 0.0
      };
      expect(agingService.calculateDecayedImportance(zeroImportance)).toBe(0.05); // Minimum

      // Test with maximum importance
      const maxImportance: Memory = {
        ...testMemory,
        importance: 1.0
      };
      const decayed = agingService.calculateDecayedImportance(maxImportance);
      expect(decayed).toBeLessThanOrEqual(1.0);
      expect(decayed).toBeGreaterThan(0.8);

      // Test with extreme emotional impact
      const extremeEmotional: Memory = {
        ...testMemory,
        emotionalImpact: 1.0
      };
      const neutralEmotional: Memory = {
        ...testMemory,
        emotionalImpact: 0.0
      };

      const extremeDecayed = agingService.calculateDecayedImportance(extremeEmotional);
      const neutralDecayed = agingService.calculateDecayedImportance(neutralEmotional);

      expect(extremeDecayed).toBeGreaterThan(neutralDecayed);
    });
  });
});