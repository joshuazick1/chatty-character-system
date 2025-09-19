import { FuzzyMemorySystem, FuzzyMemory } from './FuzzyMemorySystem';
import { VectorEmbeddingService } from './VectorEmbeddingService';
import { MemoryAgingService } from './MemoryAgingService';
import { DatabaseService } from '../storage/DatabaseInterface';
import { Memory, LifeEvent } from '../types';
import { DatabaseFactory } from '../storage/DatabaseInterface';

/**
 * Memory retrieval service that combines fuzzy memory system with database operations
 */
export class MemoryRetrievalService {
  private fuzzySystem: FuzzyMemorySystem;
  private vectorService: VectorEmbeddingService;
  private agingService: MemoryAgingService;
  private dbService: DatabaseService;

  constructor(dbService?: DatabaseService, vectorService?: VectorEmbeddingService) {
    this.fuzzySystem = new FuzzyMemorySystem();
    this.vectorService = vectorService || new VectorEmbeddingService();
    this.dbService = dbService || new DatabaseService(DatabaseFactory.create('memory'));
    this.agingService = new MemoryAgingService(this.dbService);
    this.initializeMemoryGraph();
  }

  /**
   * Initialize the memory graph with existing memories
   */
  private async initializeMemoryGraph(): Promise<void> {
    try {
      // For now, we'll initialize with sample data
      // In a production system, this would load all memories from the database
      // Since we don't have a method to get all characters without user filter,
      // we'll rely on memories being added as they're created

      console.log('Memory graph initialized (empty - will populate as memories are added)');
    } catch (error) {
      console.error('Failed to initialize memory graph:', error);
    }
  }

  /**
   * Retrieve fuzzy memories for a character
   */
  async retrieveCharacterMemories(
    characterId: string,
    queryMemoryId: string,
    maxResults: number = 10
  ): Promise<FuzzyMemory[]> {
    try {
      // Ensure the memory belongs to the character
      const memory = await this.dbService.getMemory(queryMemoryId);
      if (!memory) {
        throw new Error('Memory not found');
      }

      // Check if memory belongs to character (this would need implementation)
      // For now, assume it's valid

      return this.fuzzySystem.retrieveFuzzyMemories(queryMemoryId, maxResults);
    } catch (error) {
      console.error('Failed to retrieve character memories:', error);
      throw error;
    }
  }

  /**
   * Get memory context with fuzzy peripheral memories
   */
  async getMemoryContext(characterId: string, memoryId: string, contextSize: number = 5) {
    try {
      return this.fuzzySystem.getMemoryContext(memoryId, contextSize);
    } catch (error) {
      console.error('Failed to get memory context:', error);
      throw error;
    }
  }

  /**
   * Add a new memory to the system
   */
  async addMemory(characterId: string, memory: Omit<Memory, 'id'>): Promise<Memory> {
    try {
      // Create memory in database
      const createdMemory = await this.dbService.createMemory(memory);

      // Add to fuzzy system
      this.fuzzySystem.addMemory(createdMemory);

      // Generate and store vector embedding for RAG
      try {
        await this.vectorService.updateEmbeddingIfNeeded(createdMemory.id, createdMemory.content);
      } catch (embeddingError) {
        console.warn('Failed to generate embedding for memory, continuing without vector search:', embeddingError);
      }

      return createdMemory;
    } catch (error) {
      console.error('Failed to add memory:', error);
      throw error;
    }
  }

  /**
   * Update an existing memory
   */
  async updateMemory(memoryId: string, updates: Partial<Memory>): Promise<Memory | null> {
    try {
      const updatedMemory = await this.dbService.updateMemory(memoryId, updates);

      if (updatedMemory) {
        // Update in fuzzy system by removing and re-adding
        this.fuzzySystem.removeMemory(memoryId);
        this.fuzzySystem.addMemory(updatedMemory);

        // Update vector embedding if content changed
        if (updates.content) {
          try {
            await this.vectorService.updateEmbeddingIfNeeded(memoryId, updates.content);
          } catch (embeddingError) {
            console.warn('Failed to update embedding for memory:', embeddingError);
          }
        }
      }

      return updatedMemory;
    } catch (error) {
      console.error('Failed to update memory:', error);
      throw error;
    }
  }

  /**
   * Remove a memory from the system
   */
  async removeMemory(memoryId: string): Promise<boolean> {
    try {
      // Remove from database
      const deleted = await this.dbService.deleteMemory(memoryId);

      if (deleted) {
        // Remove from fuzzy system
        this.fuzzySystem.removeMemory(memoryId);

        // Remove vector embedding
        try {
          await this.vectorService.deleteEmbedding(memoryId);
        } catch (embeddingError) {
          console.warn('Failed to delete embedding for memory:', embeddingError);
        }
      }

      return deleted;
    } catch (error) {
      console.error('Failed to remove memory:', error);
      throw error;
    }
  }

  /**
   * Search memories by content and tags
   */
  async searchMemories(characterId: string, query: string, tags: string[] = []): Promise<Memory[]> {
    try {
      // Get all memories for the character
      const memories = await this.dbService.getMemoriesByCharacter(characterId);

      return memories.filter(memory => {
        // Check content match
        const contentMatch = memory.content.toLowerCase().includes(query.toLowerCase());

        // Check tag match
        const tagMatch = tags.length === 0 || tags.some(tag => memory.tags.includes(tag));

        return contentMatch && tagMatch;
      });
    } catch (error) {
      console.error('Failed to search memories:', error);
      throw error;
    }
  }

  /**
   * Search memories using vector similarity (RAG approach)
   */
  async searchMemoriesByVector(
    characterId: string,
    queryText: string,
    matchThreshold: number = 0.7,
    matchCount: number = 10
  ): Promise<Array<{
    memory: Memory;
    similarity: number;
    relevanceScore: number;
  }>> {
    try {
      // Search using vector similarity
      const vectorResults = await this.vectorService.searchMemoriesByText(
        queryText,
        characterId,
        matchThreshold,
        matchCount
      );

      // Get full memory objects
      const memories = await Promise.all(
        vectorResults.map(async (result) => {
          const memory = await this.dbService.getMemory(result.memoryId);
          return {
            memory: memory!,
            similarity: result.similarity,
            relevanceScore: result.similarity // Could be enhanced with additional scoring
          };
        })
      );

      return memories.filter(result => result.memory !== null);
    } catch (error) {
      console.error('Failed to search memories by vector:', error);
      // Fallback to traditional search if vector search fails
      console.log('Falling back to traditional search...');
      const traditionalResults = await this.searchMemories(characterId, queryText);
      return traditionalResults.map(memory => ({
        memory,
        similarity: 0.5, // Default similarity for fallback
        relevanceScore: 0.5
      }));
    }
  }

  /**
   * Hybrid search combining vector similarity and fuzzy memory retrieval
   */
  async hybridMemorySearch(
    characterId: string,
    queryText: string,
    maxResults: number = 10
  ): Promise<Array<{
    memory: Memory;
    similarity: number;
    distance: number;
    vaguenessLevel: number;
    combinedScore: number;
  }>> {
    try {
      // Get vector search results
      const vectorResults = await this.searchMemoriesByVector(
        characterId,
        queryText,
        0.6, // Lower threshold for broader results
        maxResults * 2 // Get more results for hybrid processing
      );

      // Get fuzzy memory results for the most similar memory
      let fuzzyResults: FuzzyMemory[] = [];
      if (vectorResults.length > 0) {
        const primaryMemory = vectorResults[0].memory;
        fuzzyResults = this.fuzzySystem.retrieveFuzzyMemories(primaryMemory.id, maxResults);
      }

      // Combine and deduplicate results
      const combinedResults = new Map<string, any>();

      // Add vector results
      vectorResults.forEach(result => {
        combinedResults.set(result.memory.id, {
          memory: result.memory,
          similarity: result.similarity,
          distance: 0, // Vector results have no distance
          vaguenessLevel: 0, // Vector results are not vague
          combinedScore: result.similarity
        });
      });

      // Add fuzzy results with lower weight
      fuzzyResults.forEach(fuzzy => {
        const existing = combinedResults.get(fuzzy.memory.id);
        if (!existing) {
          combinedResults.set(fuzzy.memory.id, {
            memory: fuzzy.memory,
            similarity: 0.5, // Default similarity for fuzzy results
            distance: fuzzy.distance,
            vaguenessLevel: fuzzy.vaguenessLevel,
            combinedScore: fuzzy.relevanceScore * 0.7 // Weight fuzzy results lower
          });
        } else {
          // If memory exists in both, take the better score
          existing.combinedScore = Math.max(existing.combinedScore, fuzzy.relevanceScore * 0.7);
          existing.distance = fuzzy.distance;
          existing.vaguenessLevel = fuzzy.vaguenessLevel;
        }
      });

      // Sort by combined score and return top results
      return Array.from(combinedResults.values())
        .sort((a, b) => b.combinedScore - a.combinedScore)
        .slice(0, maxResults);

    } catch (error) {
      console.error('Failed to perform hybrid memory search:', error);
      // Fallback to simple vector search
      const fallbackResults = await this.searchMemoriesByVector(characterId, queryText, 0.5, maxResults);
      return fallbackResults.map(result => ({
        memory: result.memory,
        similarity: result.similarity,
        distance: 0,
        vaguenessLevel: 0,
        combinedScore: result.similarity
      }));
    }
  }

  /**
   * Get memory statistics
   */
  getMemoryStats() {
    return this.fuzzySystem.getStats();
  }

  /**
   * Process life events and convert them to searchable memories
   */
  async processLifeEventForMemory(characterId: string, lifeEvent: LifeEvent): Promise<Memory | null> {
    try {
      // Only create memories for significant life events
      if (lifeEvent.importance < 0.4) {
        return null; // Skip minor events
      }

      // Create memory content based on event type
      const memoryContent = this.formatLifeEventForMemory(lifeEvent);

      // Calculate emotional impact based on event type
      const emotionalImpact = this.calculateEmotionalImpactFromLifeEvent(lifeEvent);

      // Create memory object
      const memory: Omit<Memory, 'id'> = {
        type: 'event',
        content: memoryContent,
        emotionalImpact,
        importance: lifeEvent.importance,
        timestamp: lifeEvent.timestamp,
        tags: [
          characterId,
          lifeEvent.type,
          'life_event',
          ...this.extractTagsFromLifeEvent(lifeEvent)
        ],
        relatedMemories: lifeEvent.relatedMemories || []
      };

      // Add to memory system
      const createdMemory = await this.addMemory(characterId, memory);

      // Link this memory to related life events for future reference
      await this.linkMemoryToLifeEvent(createdMemory.id, lifeEvent.id);

      return createdMemory;
    } catch (error) {
      console.error('Failed to process life event for memory:', error);
      return null;
    }
  }

  /**
   * Search memories related to life events
   */
  async searchLifeEventMemories(
    characterId: string,
    eventType?: string,
    timeRange?: { start: Date; end: Date },
    minImportance: number = 0.3
  ): Promise<Memory[]> {
    try {
      // Get all memories for character
      const memories = await this.dbService.getMemoriesByCharacter(characterId);

      return memories.filter(memory => {
        // Must be a life event memory
        if (!memory.tags.includes('life_event')) {
          return false;
        }

        // Filter by event type if specified
        if (eventType && !memory.tags.includes(eventType)) {
          return false;
        }

        // Filter by time range if specified
        if (timeRange) {
          if (memory.timestamp < timeRange.start || memory.timestamp > timeRange.end) {
            return false;
          }
        }

        // Filter by importance
        if (memory.importance < minImportance) {
          return false;
        }

        return true;
      });
    } catch (error) {
      console.error('Failed to search life event memories:', error);
      return [];
    }
  }

  /**
   * Get life event context for character development
   */
  async getLifeEventContext(characterId: string, maxEvents: number = 10): Promise<string> {
    try {
      const lifeEventMemories = await this.searchLifeEventMemories(characterId, undefined, undefined, 0.5);

      if (lifeEventMemories.length === 0) {
        return 'No significant life events recorded yet.';
      }

      // Sort by recency and importance
      const sortedMemories = lifeEventMemories
        .sort((a, b) => {
          // Primary sort: recency
          const recencyDiff = b.timestamp.getTime() - a.timestamp.getTime();
          if (Math.abs(recencyDiff) > 24 * 60 * 60 * 1000) { // More than 1 day difference
            return recencyDiff;
          }
          // Secondary sort: importance
          return b.importance - a.importance;
        })
        .slice(0, maxEvents);

      // Format as context
      let context = 'Recent significant life events:\n';
      sortedMemories.forEach((memory, index) => {
        const daysAgo = Math.floor((Date.now() - memory.timestamp.getTime()) / (24 * 60 * 60 * 1000));
        const timeStr = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`;
        context += `${index + 1}. ${memory.content} (${timeStr})\n`;
      });

      return context;
    } catch (error) {
      console.error('Failed to get life event context:', error);
      return 'Unable to retrieve life event context.';
    }
  }

  // Private helper methods for life event processing

  private formatLifeEventForMemory(lifeEvent: LifeEvent): string {
    switch (lifeEvent.type) {
      case 'emotional_event':
        return `Emotional experience: ${lifeEvent.description}`;
      case 'relationship_update':
        return `Relationship development: ${lifeEvent.description}`;
      case 'health_change':
        return `Health event: ${lifeEvent.description}`;
      case 'personality_evolution':
        return `Personal growth: ${lifeEvent.description}`;
      case 'physical_change':
        return `Physical change: ${lifeEvent.description}`;
      case 'milestone':
        return `Life milestone: ${lifeEvent.description}`;
      case 'personality_insight':
        return `Self-discovery: ${lifeEvent.description}`;
      default:
        return `Life event: ${lifeEvent.description}`;
    }
  }

  private calculateEmotionalImpactFromLifeEvent(lifeEvent: LifeEvent): number {
    switch (lifeEvent.type) {
      case 'emotional_event':
        return lifeEvent.impact?.intensity || 0.5;
      case 'relationship_update':
        return lifeEvent.impact?.relationshipImpact || 0.3;
      case 'health_change':
        return lifeEvent.impact?.severity === 'severe' ? 0.8 : 0.4;
      case 'personality_evolution':
        return 0.2; // Subtle emotional impact
      case 'milestone':
        return 0.6; // Significant but positive
      case 'personality_insight':
        return 0.4; // Moderate insight impact
      default:
        return 0.3; // Default moderate impact
    }
  }

  private extractTagsFromLifeEvent(lifeEvent: LifeEvent): string[] {
    const tags: string[] = [];

    // Add tags based on impact data
    if (lifeEvent.impact) {
      if (lifeEvent.impact.emotionalImpact && lifeEvent.impact.emotionalImpact > 0.6) {
        tags.push('high_emotion');
      }
      if (lifeEvent.impact.relationshipImpact && lifeEvent.impact.relationshipImpact > 0.5) {
        tags.push('relationship_focused');
      }
      if (lifeEvent.impact.severity === 'severe') {
        tags.push('significant');
      }
    }

    // Add tags based on description keywords
    const description = lifeEvent.description.toLowerCase();
    if (description.includes('love') || description.includes('friend')) {
      tags.push('social');
    }
    if (description.includes('work') || description.includes('career')) {
      tags.push('professional');
    }
    if (description.includes('family') || description.includes('parent')) {
      tags.push('family');
    }

    return tags;
  }

  private async linkMemoryToLifeEvent(memoryId: string, lifeEventId: string): Promise<void> {
    // This would create a link between memory and life event
    // For now, we'll just log it - in a full implementation,
    // this might create a separate linking table
    console.log(`Linked memory ${memoryId} to life event ${lifeEventId}`);
  }

  /**
   * Create a memory context for AI chat using hybrid search
   */
   async createChatContext(characterId: string, recentTopics: string[], maxMemories: number = 5): Promise<string> {
    try {
      // Combine recent topics into a search query
      const searchQuery = recentTopics.join(' ');

      if (!searchQuery.trim()) {
        return 'No specific topics provided for memory context.';
      }

      // Use hybrid search to find most relevant memories
      const relevantMemories = await this.hybridMemorySearch(
        characterId,
        searchQuery,
        maxMemories
      );

      if (relevantMemories.length === 0) {
        return 'No relevant memories found for the current conversation.';
      }

      // Add memories to fuzzy system if not already present
      relevantMemories.forEach(result => {
        if (!this.fuzzySystem.hasMemory(result.memory.id)) {
          this.fuzzySystem.addMemory(result.memory);
        }
      });

      // Use the highest scoring memory as the primary memory
      const primaryMemory = relevantMemories[0].memory;
      const context = await this.getMemoryContext(characterId, primaryMemory.id, maxMemories - 1);

      // Enhance context summary with similarity information
      let enhancedSummary = `Memory Context (based on similarity search):\n${context.contextSummary}`;

      if (relevantMemories.length > 1) {
        enhancedSummary += '\n\nAdditional relevant memories:\n';
        relevantMemories.slice(1, 3).forEach((result, index) => {
          const summary = result.vaguenessLevel > 0
            ? `... (similarity: ${(result.similarity * 100).toFixed(1)}%)`
            : result.memory.content.substring(0, 100) + '...';
          enhancedSummary += `${index + 1}. ${summary}\n`;
        });
      }

      return enhancedSummary;
    } catch (error) {
      console.error('Failed to create chat context:', error);
      return 'Unable to retrieve memory context at this time.';
    }
  }

  /**
   * Process memory aging for a character
   */
  async processMemoryAging(characterId: string): Promise<{
    updated: number;
    consolidated: number;
    cleaned: number;
  }> {
    try {
      return await this.agingService.processCharacterMemoryAging(characterId);
    } catch (error) {
      console.error('Failed to process memory aging:', error);
      return { updated: 0, consolidated: 0, cleaned: 0 };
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
      return await this.agingService.getMemoryAgingStats(characterId);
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
   * Update memory importance with aging calculations
   */
  async updateMemoryWithAging(memoryId: string): Promise<Memory | null> {
    try {
      return await this.agingService.updateMemoryImportance(memoryId);
    } catch (error) {
      console.error('Failed to update memory with aging:', error);
      return null;
    }
  }

  /**
   * Consolidate a memory for long-term retention
   */
  async consolidateMemory(memoryId: string): Promise<boolean> {
    try {
      return await this.agingService.consolidateMemory(memoryId);
    } catch (error) {
      console.error('Failed to consolidate memory:', error);
      return false;
    }
  }

  /**
   * Get memories that need aging updates
   */
  async getMemoriesNeedingAging(characterId: string, maxAgeDays: number = 7): Promise<Memory[]> {
    try {
      return await this.agingService.getMemoriesNeedingUpdate(characterId, maxAgeDays);
    } catch (error) {
      console.error('Failed to get memories needing aging:', error);
      return [];
    }
  }
}

/**
 * Factory function to create memory retrieval service
 */
export function createMemoryRetrievalService(
  dbService: DatabaseService,
  vectorService?: VectorEmbeddingService
): MemoryRetrievalService {
  return new MemoryRetrievalService(dbService, vectorService);
}