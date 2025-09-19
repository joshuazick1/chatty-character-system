import { Memory } from '../types';
import { DatabaseService } from '../storage/DatabaseInterface';

/**
 * Memory aging and importance decay service
 * Handles time-based decay, emotional impact fading, and memory consolidation
 */
export class MemoryAgingService {
  private dbService: DatabaseService;

  // Decay configuration
  private readonly BASE_DECAY_RATE = 0.001; // Base daily decay rate
  private readonly EMOTIONAL_MULTIPLIER = 0.7; // Emotional memories decay slower
  private readonly ACCESS_REINFORCEMENT = 0.1; // Importance boost per access
  private readonly CONSOLIDATION_THRESHOLD = 0.7; // Importance threshold for consolidation
  private readonly MAX_DECAY_DAYS = 365; // Maximum days before significant decay
  private readonly MIN_IMPORTANCE = 0.05; // Minimum importance before cleanup

  constructor(dbService: DatabaseService) {
    this.dbService = dbService;
  }

  /**
   * Calculate memory age in days
   */
  private getMemoryAgeInDays(memory: Memory): number {
    const now = new Date();
    const ageInMs = now.getTime() - memory.timestamp.getTime();
    return ageInMs / (1000 * 60 * 60 * 24);
  }

  /**
   * Calculate decayed importance for a memory based on time and factors
   */
  calculateDecayedImportance(memory: Memory): number {
    const now = new Date();
    const ageInDays = this.getMemoryAgeInDays(memory);
    const originalImportance = memory.originalImportance || memory.importance;

    // Base decay calculation
    let decayedImportance = originalImportance;

    // Time-based decay (exponential decay)
    const decayFactor = Math.exp(-this.BASE_DECAY_RATE * ageInDays);
    decayedImportance *= decayFactor;

    // Emotional impact modifier (strong emotions decay slower)
    const emotionalModifier = 1 + (Math.abs(memory.emotionalImpact) * this.EMOTIONAL_MULTIPLIER);
    decayedImportance *= emotionalModifier;

    // Access reinforcement (recently accessed memories maintain higher importance)
    if (memory.lastAccessed) {
      const daysSinceAccess = (now.getTime() - memory.lastAccessed.getTime()) / (1000 * 60 * 60 * 24);
      const accessBoost = Math.exp(-0.1 * daysSinceAccess) * (memory.accessCount || 0) * this.ACCESS_REINFORCEMENT;
      decayedImportance += accessBoost; // Allow boost to go above original
    }

    // Consolidation bonus (highly consolidated memories decay slower)
    if (memory.consolidationLevel && memory.consolidationLevel > 0.5) {
      const consolidationBonus = memory.consolidationLevel * 0.2;
      decayedImportance += consolidationBonus;
    }

    // Ensure importance doesn't go below minimum or above 1.0
    return Math.max(this.MIN_IMPORTANCE, Math.min(1.0, decayedImportance));
  }

  /**
   * Update memory importance with decay calculation
   */
  async updateMemoryImportance(memoryId: string): Promise<Memory | null> {
    try {
      const memory = await this.dbService.getMemory(memoryId);
      if (!memory) return null;

      const newImportance = this.calculateDecayedImportance(memory);

      // Update memory with new importance and access tracking
      const updates: Partial<Memory> = {
        importance: newImportance,
        lastAccessed: new Date(),
        accessCount: (memory.accessCount || 0) + 1,
        originalImportance: memory.originalImportance || memory.importance
      };

      return await this.dbService.updateMemory(memoryId, updates);
    } catch (error) {
      console.error('Failed to update memory importance:', error);
      return null;
    }
  }

  /**
   * Process memory consolidation for important long-term memories
   */
  async consolidateMemory(memoryId: string): Promise<boolean> {
    try {
      const memory = await this.dbService.getMemory(memoryId);
      if (!memory) return false;

      // Only consolidate memories above threshold and not too recent
      const ageInDays = this.getMemoryAgeInDays(memory);
      if (memory.importance < this.CONSOLIDATION_THRESHOLD || ageInDays < 30) {
        return false;
      }

      // Calculate consolidation level based on importance and age
      const consolidationLevel = Math.min(1.0, (memory.importance * 0.8) + (ageInDays / 365) * 0.2);

      // Reduce decay rate for consolidated memories
      const decayRate = Math.max(0.1, 1 - consolidationLevel);

      const updates: Partial<Memory> = {
        consolidationLevel,
        decayRate,
        tags: [...memory.tags, 'consolidated']
      };

      await this.dbService.updateMemory(memoryId, updates);
      return true;
    } catch (error) {
      console.error('Failed to consolidate memory:', error);
      return false;
    }
  }

  /**
   * Process memory consolidation for all eligible memories of a character
   */
  async processMemoryConsolidation(characterId: string): Promise<number> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);
      let consolidatedCount = 0;

      for (const memory of memories) {
        // Skip already consolidated memories
        if (memory.consolidationLevel && memory.consolidationLevel > 0.5) {
          continue;
        }

        if (await this.consolidateMemory(memory.id)) {
          consolidatedCount++;
        }
      }

      return consolidatedCount;
    } catch (error) {
      console.error('Failed to process memory consolidation:', error);
      return 0;
    }
  }

  /**
   * Create memory clusters for better organization and retrieval
   */
  async createMemoryClusters(characterId: string): Promise<{
    clusters: Array<{
      theme: string;
      memories: Memory[];
      averageImportance: number;
      consolidationLevel: number;
    }>;
    totalClusters: number;
  }> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);

      // Group memories by themes based on tags and content similarity
      const clusters = new Map<string, Memory[]>();

      memories.forEach(memory => {
        // Use tags as clustering keys
        memory.tags.forEach(tag => {
          if (!tag.includes('characterId') && !tag.includes('archived')) {
            if (!clusters.has(tag)) {
              clusters.set(tag, []);
            }
            clusters.get(tag)!.push(memory);
          }
        });
      });

      // Convert to cluster objects with statistics
      const clusterResults = Array.from(clusters.entries())
        .filter(([_, clusterMemories]) => clusterMemories.length >= 2) // Only clusters with multiple memories
        .map(([theme, clusterMemories]) => {
          const averageImportance = clusterMemories.reduce((sum, m) => sum + m.importance, 0) / clusterMemories.length;
          const consolidationLevel = clusterMemories.reduce((sum, m) => sum + (m.consolidationLevel || 0), 0) / clusterMemories.length;

          return {
            theme,
            memories: clusterMemories,
            averageImportance,
            consolidationLevel
          };
        })
        .sort((a, b) => b.averageImportance - a.averageImportance); // Sort by importance

      return {
        clusters: clusterResults,
        totalClusters: clusterResults.length
      };
    } catch (error) {
      console.error('Failed to create memory clusters:', error);
      return {
        clusters: [],
        totalClusters: 0
      };
    }
  }

  /**
   * Optimize memory storage by consolidating similar memories
   */
  async optimizeMemoryStorage(characterId: string): Promise<{
    consolidated: number;
    archived: number;
    optimized: number;
  }> {
    try {
      let consolidated = 0;
      let archived = 0;
      let optimized = 0;

      // Process consolidation
      consolidated = await this.processMemoryConsolidation(characterId);

      // Archive old memories
      try {
        archived = await (this.dbService as any).archiveOldMemories(characterId, 365); // Archive memories older than 1 year
      } catch (error) {
        console.warn('Archive method not available, skipping archiving');
        archived = 0;
      }

      // Update optimization count
      optimized = consolidated + archived;

      return { consolidated, archived, optimized };
    } catch (error) {
      console.error('Failed to optimize memory storage:', error);
      return { consolidated: 0, archived: 0, optimized: 0 };
    }
  }

  /**
   * Batch process memory aging for all memories of a character
   */
  async processCharacterMemoryAging(characterId: string): Promise<{
    updated: number;
    consolidated: number;
    cleaned: number;
  }> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);
      let updated = 0;
      let consolidated = 0;
      let cleaned = 0;

      for (const memory of memories) {
        // Update importance with decay
        const updatedMemory = await this.updateMemoryImportance(memory.id);
        if (updatedMemory) {
          updated++;

          // Check if memory should be consolidated
          if (await this.consolidateMemory(memory.id)) {
            consolidated++;
          }

          // Check if memory should be cleaned up
          if (this.shouldCleanupMemory(updatedMemory)) {
            await this.cleanupMemory(memory.id);
            cleaned++;
          }
        }
      }

      return { updated, consolidated, cleaned };
    } catch (error) {
      console.error('Failed to process character memory aging:', error);
      return { updated: 0, consolidated: 0, cleaned: 0 };
    }
  }

  /**
   * Get memories that need aging updates (older than threshold)
   */
  async getMemoriesNeedingUpdate(characterId: string, maxAgeDays: number = 7): Promise<Memory[]> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);
      const now = new Date();
      const thresholdTime = now.getTime() - (maxAgeDays * 24 * 60 * 60 * 1000);

      return memories.filter(memory => {
        // Never updated or last updated more than threshold ago
        return !memory.lastAccessed || memory.lastAccessed.getTime() < thresholdTime;
      });
    } catch (error) {
      console.error('Failed to get memories needing update:', error);
      return [];
    }
  }

  /**
   * Get memory aging statistics for a character
   */
  async getMemoryAgingStats(characterId: string): Promise<{
    totalMemories: number;
    averageImportance: number;
    consolidatedCount: number;
    recentAccessCount: number;
    oldestMemory: Date | null;
    newestMemory: Date | null;
  }> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);

      if (memories.length === 0) {
        return {
          totalMemories: 0,
          averageImportance: 0,
          consolidatedCount: 0,
          recentAccessCount: 0,
          oldestMemory: null,
          newestMemory: null
        };
      }

      const now = new Date();
      const oneWeekAgo = now.getTime() - (7 * 24 * 60 * 60 * 1000);

      const stats = {
        totalMemories: memories.length,
        averageImportance: memories.reduce((sum, m) => sum + m.importance, 0) / memories.length,
        consolidatedCount: memories.filter(m => (m.consolidationLevel || 0) > 0.5).length,
        recentAccessCount: memories.filter(m => m.lastAccessed && m.lastAccessed.getTime() > oneWeekAgo).length,
        oldestMemory: new Date(Math.min(...memories.map(m => m.timestamp.getTime()))),
        newestMemory: new Date(Math.max(...memories.map(m => m.timestamp.getTime())))
      };

      return stats;
    } catch (error) {
      console.error('Failed to get memory aging stats:', error);
      return {
        totalMemories: 0,
        averageImportance: 0,
        consolidatedCount: 0,
        recentAccessCount: 0,
        oldestMemory: null,
        newestMemory: null
      };
    }
  }

  /**
   * Determine if a memory should be cleaned up
   */
  private shouldCleanupMemory(memory: Memory): boolean {
    const ageInDays = this.getMemoryAgeInDays(memory);

    // Very old memories with low importance
    if (ageInDays > this.MAX_DECAY_DAYS && memory.importance < this.MIN_IMPORTANCE * 2) {
      return true;
    }

    // Memories that haven't been accessed in a very long time and have low importance
    if (memory.lastAccessed) {
      const daysSinceAccess = (new Date().getTime() - memory.lastAccessed.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceAccess > this.MAX_DECAY_DAYS * 2 && memory.importance < this.MIN_IMPORTANCE * 3) {
        return true;
      }
    }

    return false;
  }

  /**
   * Clean up old, low-importance memories
   */
  private async cleanupMemory(memoryId: string): Promise<void> {
    try {
      // Instead of deleting, we could archive them
      // For now, we'll mark them with a cleanup tag
      const memory = await this.dbService.getMemory(memoryId);
      if (memory) {
        const updates: Partial<Memory> = {
          tags: [...memory.tags, 'archived', 'low_importance'],
          importance: this.MIN_IMPORTANCE
        };
        await this.dbService.updateMemory(memoryId, updates);
      }
    } catch (error) {
      console.error('Failed to cleanup memory:', error);
    }
  }

  /**
   * Automatic cleanup system for old memories
   */
  async performAutomaticCleanup(characterId: string): Promise<{
    archived: number;
    deleted: number;
    optimized: number;
  }> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);
      let archived = 0;
      let deleted = 0;

      const now = new Date();
      const veryOldThreshold = now.getTime() - (this.MAX_DECAY_DAYS * 24 * 60 * 60 * 1000);
      const oldThreshold = now.getTime() - ((this.MAX_DECAY_DAYS / 2) * 24 * 60 * 60 * 1000);

      for (const memory of memories) {
        const ageInMs = now.getTime() - memory.timestamp.getTime();

        // Very old memories with very low importance - delete
        if (ageInMs > veryOldThreshold && memory.importance < this.MIN_IMPORTANCE * 0.5) {
          try {
            await this.dbService.deleteMemory(memory.id);
            deleted++;
          } catch (error) {
            console.warn(`Failed to delete memory ${memory.id}:`, error);
          }
        }
        // Old memories with low importance - archive
        else if (ageInMs > oldThreshold && memory.importance < this.MIN_IMPORTANCE * 2) {
          await this.cleanupMemory(memory.id);
          archived++;
        }
      }

      return {
        archived,
        deleted,
        optimized: archived + deleted
      };
    } catch (error) {
      console.error('Failed to perform automatic cleanup:', error);
      return { archived: 0, deleted: 0, optimized: 0 };
    }
  }

  /**
   * Get cleanup recommendations for a character
   */
  async getCleanupRecommendations(characterId: string): Promise<{
    memoriesToArchive: Memory[];
    memoriesToDelete: Memory[];
    totalSize: number;
    recommendedAction: string;
  }> {
    try {
      const memories = await this.dbService.getMemoriesByCharacter(characterId);
      const memoriesToArchive: Memory[] = [];
      const memoriesToDelete: Memory[] = [];

      const now = new Date();
      const oldThreshold = now.getTime() - ((this.MAX_DECAY_DAYS / 2) * 24 * 60 * 60 * 1000);
      const veryOldThreshold = now.getTime() - (this.MAX_DECAY_DAYS * 24 * 60 * 60 * 1000);

      memories.forEach(memory => {
        const ageInMs = now.getTime() - memory.timestamp.getTime();

        if (ageInMs > veryOldThreshold && memory.importance < this.MIN_IMPORTANCE * 0.5) {
          memoriesToDelete.push(memory);
        } else if (ageInMs > oldThreshold && memory.importance < this.MIN_IMPORTANCE * 2) {
          memoriesToArchive.push(memory);
        }
      });

      const totalSize = memoriesToArchive.length + memoriesToDelete.length;
      let recommendedAction = 'No cleanup needed';

      if (totalSize > 50) {
        recommendedAction = 'Major cleanup recommended - many old memories';
      } else if (totalSize > 20) {
        recommendedAction = 'Moderate cleanup recommended';
      } else if (totalSize > 0) {
        recommendedAction = 'Light cleanup recommended';
      }

      return {
        memoriesToArchive,
        memoriesToDelete,
        totalSize,
        recommendedAction
      };
    } catch (error) {
      console.error('Failed to get cleanup recommendations:', error);
      return {
        memoriesToArchive: [],
        memoriesToDelete: [],
        totalSize: 0,
        recommendedAction: 'Unable to analyze'
      };
    }
  }



  /**
   * Calculate optimal decay rate for a memory based on its characteristics
   */
  calculateOptimalDecayRate(memory: Memory): number {
    let decayRate = this.BASE_DECAY_RATE;

    // Emotional memories decay slower
    decayRate *= (1 - Math.abs(memory.emotionalImpact) * 0.5);

    // Important memories decay slower
    decayRate *= (1 - memory.importance * 0.3);

    // Consolidated memories decay much slower
    if (memory.consolidationLevel) {
      decayRate *= (1 - memory.consolidationLevel * 0.7);
    }

    return Math.max(0.0001, decayRate); // Minimum decay rate
  }
}

/**
 * Factory function to create memory aging service
 */
export function createMemoryAgingService(dbService: DatabaseService): MemoryAgingService {
  return new MemoryAgingService(dbService);
}