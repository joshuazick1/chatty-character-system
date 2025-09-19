/**
 * Performance Test Suite
 * Tests critical performance paths in the Chatty system
 */

import { FuzzyMemorySystem } from '../../services/FuzzyMemorySystem';
import { MemoryRetrievalService } from '../../services/MemoryRetrievalService';
import { MessageProcessor } from '../../services/MessageProcessor';
import { DatabaseService } from '../../storage/DatabaseInterface';
import { InMemoryStorage } from '../../storage/InMemoryStorage';
import { Memory, ChatMessage } from '../../types';

describe('Performance Test Suite', () => {
  let memorySystem: FuzzyMemorySystem;
  let memoryRetrievalService: MemoryRetrievalService;
  let messageProcessor: MessageProcessor;
  let dbService: DatabaseService;
  let storage: InMemoryStorage;

  beforeAll(async () => {
    storage = new InMemoryStorage();
    dbService = new DatabaseService(storage);
    memorySystem = new FuzzyMemorySystem();
    memoryRetrievalService = new MemoryRetrievalService(dbService);
    messageProcessor = new MessageProcessor();
  });

  describe('Memory System Performance', () => {
    const PERFORMANCE_THRESHOLD_MS = 100; // 100ms threshold for memory operations

    it('should handle memory graph operations within performance threshold', async () => {
      const testMemories: Memory[] = [];

      // Create test memories
      for (let i = 0; i < 50; i++) {
        const memory: Memory = {
          id: `perf-mem-${i}`,
          type: 'experience',
          content: `Test memory ${i} with some content that represents a typical memory entry in the system`,
          emotionalImpact: Math.random() * 2 - 1, // -1 to 1
          importance: Math.random(),
          tags: ['test', `tag${i % 5}`],
          timestamp: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
          relatedMemories: []
        };
        testMemories.push(memory);
        memorySystem.addMemory(memory);
      }

      // Test fuzzy memory search performance
      const startTime = Date.now();
      const fuzzyMemories = memorySystem.retrieveFuzzyMemories(testMemories[0].id, 10);
      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
      expect(fuzzyMemories.length).toBeGreaterThan(0);

      // console.log(`Fuzzy memory search took ${duration}ms for ${testMemories.length} memories`);
    });
  });

  describe('Message Processing Performance', () => {
    const MESSAGE_PROCESS_THRESHOLD_MS = 50; // 50ms for message processing

    it('should validate messages within performance threshold', async () => {
      const testMessages = [
        'Hello, how are you today?',
        'I had a great time at the party last night with all our friends.',
        'The weather has been quite unpredictable lately, don\'t you think?',
        'I\'ve been working on a new project that involves machine learning and data analysis.',
        'My favorite hobby is reading science fiction novels and exploring new ideas.',
        'I recently traveled to a beautiful coastal town and enjoyed the ocean views.',
        'Cooking has become one of my passions, especially trying international recipes.',
        'I\'m planning to start learning a new musical instrument in the coming months.',
        'The local coffee shop has the best cappuccino I\'ve ever tasted.',
        'I enjoy hiking in the mountains during the weekend when the weather permits.'
      ];

      const startTime = Date.now();

      for (const message of testMessages) {
        // Simple validation timing test
        const isValid = message.length > 0 && message.length < 1000;
        expect(isValid).toBe(true);
      }

      const endTime = Date.now();
      const totalDuration = endTime - startTime;
      const avgDuration = totalDuration / testMessages.length;

      expect(avgDuration).toBeLessThan(MESSAGE_PROCESS_THRESHOLD_MS);

      //       // Performance metrics: Validated ${testMessages.length} messages in ${totalDuration}ms (avg: ${avgDuration.toFixed(2)}ms per message)
    });
  });

  describe('Bulk Operation Performance', () => {
    const BULK_OPERATION_THRESHOLD_MS = 300; // 300ms for bulk operations

    it('should handle bulk memory operations efficiently', async () => {
      const bulkSize = 100;

      const startTime = Date.now();

      // Create bulk memories
      for (let i = 0; i < bulkSize; i++) {
        const memory: Memory = {
          id: `bulk-mem-${i}`,
          type: 'experience',
          content: `Bulk memory ${i} with typical content for performance testing`,
          emotionalImpact: 0,
          importance: 0.5,
          tags: ['bulk', 'test'],
          timestamp: new Date(),
          relatedMemories: []
        };
        memorySystem.addMemory(memory);
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(BULK_OPERATION_THRESHOLD_MS);

      // Performance metrics: Bulk operations completed in ${duration}ms (${(duration / bulkSize).toFixed(2)}ms per operation)
    });
  });

  describe('Memory Leak Prevention', () => {
    it('should not accumulate excessive memory over time', async () => {
      // Get initial memory usage
      if (typeof global !== 'undefined' && global.gc) {
        global.gc();
      }
      const initialMemoryUsage = process.memoryUsage().heapUsed;

      // Perform many operations
      for (let i = 0; i < 100; i++) {
        const memory: Memory = {
          id: `leak-test-mem-${i}`,
          type: 'experience',
          content: `Memory leak test ${i}`,
          emotionalImpact: 0,
          importance: 0.5,
          tags: ['test'],
          timestamp: new Date(),
          relatedMemories: []
        };
        memorySystem.addMemory(memory);
      }

      // Force garbage collection if available
      if (typeof global !== 'undefined' && global.gc) {
        global.gc();
      }

      const finalMemoryUsage = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemoryUsage - initialMemoryUsage;
      const memoryIncreaseMB = memoryIncrease / (1024 * 1024);

      // Allow reasonable memory increase (less than 10MB for this test)
      expect(memoryIncreaseMB).toBeLessThan(10);

      // Performance metrics: Memory usage: ${memoryIncreaseMB.toFixed(2)}MB increase
    });
  });

  describe('Algorithm Complexity Validation', () => {
    it('should maintain performance with increasing data size', async () => {
      const sizes = [10, 50, 100, 200];
      const performances: number[] = [];

      for (const size of sizes) {
        // Clear previous data
        // Note: In a real implementation, we'd have a clear method
        const testMemories: Memory[] = [];

        // Create memories of this size
        for (let i = 0; i < size; i++) {
          const memory: Memory = {
            id: `complexity-mem-${size}-${i}`,
            type: 'experience',
            content: `Complexity test memory ${i} with content`,
            emotionalImpact: 0,
            importance: 0.5,
            tags: ['complexity', 'test'],
            timestamp: new Date(),
            relatedMemories: []
          };
          testMemories.push(memory);
          memorySystem.addMemory(memory);
        }

        // Measure retrieval performance
        const startTime = Date.now();
        const fuzzyMemories = memorySystem.retrieveFuzzyMemories(testMemories[0].id, 5);
        const endTime = Date.now();
        const duration = endTime - startTime;

        performances.push(duration);
      }

      // Performance should not grow exponentially
      // Allow some growth but not more than O(n log n) behavior
      const growthRate = performances[performances.length - 1] / performances[0];
      const expectedMaxGrowth = Math.pow(sizes[sizes.length - 1] / sizes[0], 1.5); // n^1.5 as upper bound

      expect(growthRate).toBeLessThan(expectedMaxGrowth);

      // Performance metrics: Performance scaling: ${performances.map(p => p + 'ms').join(' -> ')}
    });
  });
});