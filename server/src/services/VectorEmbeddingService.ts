import OpenAI from 'openai';
import { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseClient } from '../config/supabase';

export type EmbeddingProvider = 'openai' | 'ollama';

export interface EmbeddingConfig {
  provider: EmbeddingProvider;
  model: string;
  dimensions: number;
  baseUrl?: string;
  apiKey?: string;
}

/**
 * Vector embedding service for RAG memory system
 * Handles embedding generation and similarity search
 * Supports multiple providers: OpenAI and Ollama
 */
export class VectorEmbeddingService {
  private openai: OpenAI | null = null;
  private supabase: SupabaseClient | null;
  private config: EmbeddingConfig;

  constructor(config?: Partial<EmbeddingConfig>, supabaseClient?: SupabaseClient | null) {
    this.supabase = supabaseClient === null ? null : (supabaseClient || createSupabaseClient());

    // Default to Ollama with nomic-embed-text if no config provided
    this.config = {
      provider: 'ollama',
      model: 'nomic-embed-text:latest',
      dimensions: 768, // nomic-embed-text dimensions
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://192.168.42.67:5100',
      ...config
    };

    // Initialize OpenAI client if needed
    if (this.config.provider === 'openai' || !config) {
      this.openai = new OpenAI({
        apiKey: this.config.apiKey || process.env.OPENAI_API_KEY || 'dummy-key'
      });
    }
  }

  /**
   * Generate embedding for text content
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      if (!text || text.trim().length === 0) {
        throw new Error('Cannot generate embedding for empty text');
      }

      // Truncate text if too long (different limits for different providers)
      const maxLength = this.config.provider === 'openai' ? 8000 : 32000;
      const truncatedText = text.length > maxLength ? text.substring(0, maxLength) : text;

      if (this.config.provider === 'ollama') {
        return this.generateOllamaEmbedding(truncatedText);
      } else {
        return this.generateOpenAIEmbedding(truncatedText);
      }
    } catch (error) {
      console.error('Failed to generate embedding:', error);
      throw new Error(`Embedding generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate embedding using Ollama
   */
  private async generateOllamaEmbedding(text: string): Promise<number[]> {
    try {
      const response = await fetch(`${this.config.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          input: text,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json() as { embedding?: number[] };

      if (!data.embedding || !Array.isArray(data.embedding)) {
        throw new Error('Invalid embedding response from Ollama');
      }

      return data.embedding;
    } catch (error) {
      console.error('Ollama embedding generation failed:', error);
      throw error;
    }
  }

  /**
   * Generate embedding using OpenAI
   */
  private async generateOpenAIEmbedding(text: string): Promise<number[]> {
    try {
      if (!this.openai) {
        throw new Error('OpenAI client not initialized');
      }

      const response = await this.openai.embeddings.create({
        model: this.config.model,
        input: text,
        encoding_format: 'float'
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('OpenAI embedding generation failed:', error);
      throw error;
    }
  }

  /**
   * Store embedding for a memory
   */
  async storeEmbedding(memoryId: string, embedding: number[], content: string): Promise<void> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot store embedding');
    }

    try {
      const contentHash = this.generateContentHash(content);

      const { error } = await this.supabase
        .from('chatty_memory_embeddings')
        .upsert({
          memory_id: memoryId,
          embedding: `[${embedding.join(',')}]`, // Convert to PostgreSQL vector format
          content_hash: contentHash,
          model_used: this.config.model,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
    } catch (error) {
      console.error('Failed to store embedding:', error);
      throw error;
    }
  }

  /**
   * Get embedding for a memory
   */
  async getEmbedding(memoryId: string): Promise<number[] | null> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot get embedding');
    }

    try {
      const { data, error } = await this.supabase
        .from('chatty_memory_embeddings')
        .select('embedding')
        .eq('memory_id', memoryId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        throw error;
      }

      // Parse the vector string back to array
      const vectorString = data.embedding;
      return vectorString
        .slice(1, -1) // Remove brackets
        .split(',')
        .map((s: string) => parseFloat(s.trim()));
    } catch (error) {
      console.error('Failed to get embedding:', error);
      throw error;
    }
  }

  /**
   * Search for similar memories using vector similarity
   */
  async searchSimilarMemories(
    queryEmbedding: number[],
    characterId: string,
    matchThreshold: number = 0.7,
    matchCount: number = 10
  ): Promise<Array<{
    memoryId: string;
    similarity: number;
    content: string;
    emotionalImpact: number;
    importance: number;
    tags: string[];
    timestamp: Date;
  }>> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot search memories');
    }

    try {
      const { data, error } = await this.supabase.rpc('search_similar_memories', {
        query_embedding: `[${queryEmbedding.join(',')}]`,
        character_id: characterId,
        match_threshold: matchThreshold,
        match_count: matchCount
      });

      if (error) throw error;

      return data.map((row: any) => ({
        memoryId: row.memory_id,
        similarity: parseFloat(row.similarity),
        content: row.content,
        emotionalImpact: parseFloat(row.emotional_impact),
        importance: parseFloat(row.importance),
        tags: row.tags || [],
        timestamp: new Date(row.timestamp)
      }));
    } catch (error) {
      console.error('Failed to search similar memories:', error);
      throw error;
    }
  }

  /**
   * Search memories by text content (generates embedding on-the-fly)
   */
  async searchMemoriesByText(
    queryText: string,
    characterId: string,
    matchThreshold: number = 0.7,
    matchCount: number = 10
  ): Promise<Array<{
    memoryId: string;
    similarity: number;
    content: string;
    emotionalImpact: number;
    importance: number;
    tags: string[];
    timestamp: Date;
  }>> {
    try {
      const queryEmbedding = await this.generateEmbedding(queryText);
      return this.searchSimilarMemories(queryEmbedding, characterId, matchThreshold, matchCount);
    } catch (error) {
      console.error('Failed to search memories by text:', error);
      throw error;
    }
  }

  /**
   * Update embedding for a memory (if content changed)
   */
  async updateEmbeddingIfNeeded(memoryId: string, content: string): Promise<boolean> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot update embedding');
    }

    try {
      const currentEmbedding = await this.getEmbedding(memoryId);
      const contentHash = this.generateContentHash(content);

      // Check if we need to update
      const { data: existingData, error: fetchError } = await this.supabase
        .from('chatty_memory_embeddings')
        .select('content_hash')
        .eq('memory_id', memoryId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

      // If no existing embedding or content hash changed, generate new embedding
      if (!existingData || existingData.content_hash !== contentHash) {
        const newEmbedding = await this.generateEmbedding(content);
        await this.storeEmbedding(memoryId, newEmbedding, content);
        return true; // Embedding was updated
      }

      return false; // No update needed
    } catch (error) {
      console.error('Failed to update embedding:', error);
      throw error;
    }
  }

  /**
   * Delete embedding for a memory
   */
  async deleteEmbedding(memoryId: string): Promise<void> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot delete embedding');
    }

    try {
      const { error } = await this.supabase
        .from('chatty_memory_embeddings')
        .delete()
        .eq('memory_id', memoryId);

      if (error) throw error;
    } catch (error) {
      console.error('Failed to delete embedding:', error);
      throw error;
    }
  }

  /**
   * Generate content hash for change detection
   */
  private generateContentHash(content: string): string {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(content).digest('hex').substring(0, 64);
  }

  /**
   * Get embedding statistics
   */
  async getEmbeddingStats(characterId?: string): Promise<{
    totalEmbeddings: number;
    averageSimilarity?: number;
    modelUsed: string;
    lastUpdated?: Date;
  }> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot get embedding stats');
    }

    try {
      let query = this.supabase
        .from('chatty_memory_embeddings')
        .select('model_used, updated_at');

      if (characterId) {
        query = query.eq('memory_id', characterId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        totalEmbeddings: data.length,
        modelUsed: data[0]?.model_used || this.config.model,
        lastUpdated: data.length > 0 ? new Date(Math.max(...data.map(d => new Date(d.updated_at).getTime()))) : undefined
      };
    } catch (error) {
      console.error('Failed to get embedding stats:', error);
      throw error;
    }
  }

  /**
   * Batch generate embeddings for multiple memories
   */
  async batchGenerateEmbeddings(
    memories: Array<{ id: string; content: string }>,
    batchSize: number = 10
  ): Promise<void> {
    if (!this.supabase) {
      throw new Error('Supabase client not available - cannot batch generate embeddings');
    }

    try {
      for (let i = 0; i < memories.length; i += batchSize) {
        const batch = memories.slice(i, i + batchSize);

        // Generate embeddings for batch
        const embeddings = await Promise.all(
          batch.map(memory => this.generateEmbedding(memory.content))
        );

        // Store embeddings
        const embeddingInserts = batch.map((memory, index) => ({
          memory_id: memory.id,
          embedding: `[${embeddings[index].join(',')}]`,
          content_hash: this.generateContentHash(memory.content),
          model_used: this.config.model
        }));

        const { error } = await this.supabase
          .from('chatty_memory_embeddings')
          .upsert(embeddingInserts);

        if (error) throw error;

        console.log(`Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(memories.length / batchSize)}`);
      }
    } catch (error) {
      console.error('Failed to batch generate embeddings:', error);
      throw error;
    }
  }
}

/**
 * Factory function to create vector embedding service
 */
export function createVectorEmbeddingService(
  config?: Partial<EmbeddingConfig>,
  supabaseClient?: SupabaseClient
): VectorEmbeddingService {
  return new VectorEmbeddingService(config, supabaseClient);
}