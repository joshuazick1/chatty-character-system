import { Memory } from '../types';

/**
 * Memory node in the adjacency graph
 */
interface MemoryNode {
  memory: Memory;
  connections: Map<string, number>; // memoryId -> connection strength (0-1)
  centrality: number; // measure of how connected this memory is
}

/**
 * Retrieved memory with vagueness level
 */
export interface FuzzyMemory {
  memory: Memory;
  distance: number; // distance from the query memory (0 = exact match)
  vaguenessLevel: number; // 0 = full detail, 1 = minimal detail
  summary?: string; // summarized version based on vagueness
  relevanceScore: number; // overall relevance (0-1)
}

/**
 * Fuzzy memory retrieval system
 * Implements memory retrieval with peripheral summaries that become more vague with distance
 */
export class FuzzyMemorySystem {
  private memoryGraph: Map<string, MemoryNode> = new Map();
  private maxDistance: number = 3; // maximum distance to search
  private vaguenessThresholds: number[] = [0.2, 0.5, 0.8]; // distance thresholds for vagueness levels

  /**
   * Add a memory to the graph
   */
  addMemory(memory: Memory): void {
    const node: MemoryNode = {
      memory,
      connections: new Map(),
      centrality: 0
    };

    // Add connections based on related memories
    memory.relatedMemories.forEach(relatedId => {
      node.connections.set(relatedId, 0.8); // default connection strength
    });

    // Add connections based on tags (weaker connections)
    memory.tags.forEach(tag => {
      // Find other memories with same tags
      this.memoryGraph.forEach((otherNode, otherId) => {
        if (otherId !== memory.id && otherNode.memory.tags.includes(tag)) {
          const strength = 0.3; // weaker connection for tag matches
          node.connections.set(otherId, strength);
          otherNode.connections.set(memory.id, strength);
        }
      });
    });

    this.memoryGraph.set(memory.id, node);
    this.updateCentrality();
  }

  /**
   * Update centrality scores for all nodes
   */
  private updateCentrality(): void {
    this.memoryGraph.forEach((node) => {
      let centrality = 0;
      node.connections.forEach((strength) => {
        centrality += strength;
      });
      node.centrality = centrality / Math.max(1, node.connections.size);
    });
  }

  /**
   * Retrieve memories with fuzzy peripheral summaries
   */
  retrieveFuzzyMemories(queryMemoryId: string, maxResults: number = 10): FuzzyMemory[] {
    const startNode = this.memoryGraph.get(queryMemoryId);
    if (!startNode) {
      return [];
    }

    const visited = new Set<string>();
    const distances = new Map<string, number>();
    const results: FuzzyMemory[] = [];

    // BFS to find all reachable memories within maxDistance
    const queue: Array<{ id: string; distance: number }> = [{ id: queryMemoryId, distance: 0 }];
    distances.set(queryMemoryId, 0);

    while (queue.length > 0) {
      const { id, distance } = queue.shift()!;
      if (visited.has(id) || distance > this.maxDistance) continue;

      visited.add(id);
      const node = this.memoryGraph.get(id)!;

      // Calculate vagueness level based on distance
      const vaguenessLevel = this.calculateVaguenessLevel(distance);

      // Generate summary if needed
      const summary = vaguenessLevel > 0 ? this.generateSummary(node.memory, vaguenessLevel) : undefined;

      // Calculate relevance score
      const relevanceScore = this.calculateRelevanceScore(node, distance, startNode);

      results.push({
        memory: node.memory,
        distance,
        vaguenessLevel,
        summary,
        relevanceScore
      });

      // Add connected memories to queue
      node.connections.forEach((strength, connectedId) => {
        if (!distances.has(connectedId) || distances.get(connectedId)! > distance + 1) {
          distances.set(connectedId, distance + 1);
          queue.push({ id: connectedId, distance: distance + 1 });
        }
      });
    }

    // Sort by relevance and distance, then limit results
    return results
      .sort((a, b) => {
        // Primary sort: relevance score (higher is better)
        if (Math.abs(a.relevanceScore - b.relevanceScore) > 0.01) {
          return b.relevanceScore - a.relevanceScore;
        }
        // Secondary sort: distance (closer is better)
        return a.distance - b.distance;
      })
      .slice(0, maxResults);
  }

  /**
   * Calculate vagueness level based on distance
   */
  private calculateVaguenessLevel(distance: number): number {
    if (distance === 0) return 0; // exact memory, full detail

    // Find the appropriate vagueness level
    for (let i = 0; i < this.vaguenessThresholds.length; i++) {
      if (distance <= this.vaguenessThresholds[i]) {
        return (i + 1) / this.vaguenessThresholds.length;
      }
    }

    return 1; // maximum vagueness
  }

  /**
   * Generate a summary with appropriate vagueness level
   */
  private generateSummary(memory: Memory, vaguenessLevel: number): string {
    const content = memory.content;

    if (vaguenessLevel < 0.3) {
      // Low vagueness: keep most details
      return content.length > 200 ? content.substring(0, 200) + '...' : content;
    } else if (vaguenessLevel < 0.7) {
      // Medium vagueness: summarize key points
      const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
      if (sentences.length <= 2) return content;

      // Keep first and last sentence, summarize middle
      return `${sentences[0].trim()}. ... ${sentences[sentences.length - 1].trim()}.`;
    } else {
      // High vagueness: very brief summary
      const words = content.split(/\s+/).slice(0, 10);
      return `${words.join(' ')}...`;
    }
  }

  /**
   * Calculate relevance score for a memory
   */
  private calculateRelevanceScore(node: MemoryNode, distance: number, startNode: MemoryNode): number {
    let score = 0;

    // Distance factor (closer = higher score)
    const distanceFactor = Math.max(0, 1 - (distance / this.maxDistance));
    score += distanceFactor * 0.4;

    // Connection strength factor
    const connectionStrength = startNode.connections.get(node.memory.id) || 0;
    score += connectionStrength * 0.3;

    // Centrality factor (more connected memories are more relevant)
    score += node.centrality * 0.2;

    // Importance factor
    score += node.memory.importance * 0.1;

    return Math.min(1, Math.max(0, score));
  }

  /**
   * Get memory context with fuzzy peripheral memories
   */
  getMemoryContext(queryMemoryId: string, contextSize: number = 5): {
    primaryMemory: Memory;
    peripheralMemories: FuzzyMemory[];
    contextSummary: string;
  } {
    const fuzzyMemories = this.retrieveFuzzyMemories(queryMemoryId, contextSize + 1);
    const primaryMemory = fuzzyMemories.find(fm => fm.distance === 0)?.memory;

    if (!primaryMemory) {
      throw new Error('Primary memory not found');
    }

    const peripheralMemories = fuzzyMemories.filter(fm => fm.distance > 0);

    // Generate context summary
    const contextSummary = this.generateContextSummary(primaryMemory, peripheralMemories);

    return {
      primaryMemory,
      peripheralMemories,
      contextSummary
    };
  }

  /**
   * Generate a comprehensive context summary
   */
  private generateContextSummary(primaryMemory: Memory, peripheralMemories: FuzzyMemory[]): string {
    let summary = `Primary memory: ${primaryMemory.content.substring(0, 100)}...\n\n`;

    if (peripheralMemories.length > 0) {
      summary += 'Related memories:\n';
      peripheralMemories.forEach((fm, index) => {
        const summaryText = fm.summary || fm.memory.content.substring(0, 50);
        summary += `${index + 1}. (Distance: ${fm.distance}) ${summaryText}...\n`;
      });
    }

    return summary;
  }

  /**
   * Remove a memory from the graph
   */
  removeMemory(memoryId: string): void {
    const node = this.memoryGraph.get(memoryId);
    if (!node) return;

    // Remove connections to this memory from other nodes
    this.memoryGraph.forEach(otherNode => {
      otherNode.connections.delete(memoryId);
    });

    // Remove the memory itself
    this.memoryGraph.delete(memoryId);
    this.updateCentrality();
  }

  /**
   * Check if a memory exists in the graph
   */
  hasMemory(memoryId: string): boolean {
    return this.memoryGraph.has(memoryId);
  }

  /**
   * Get statistics about the memory graph
   */
  getStats(): {
    totalMemories: number;
    totalConnections: number;
    averageCentrality: number;
    mostConnectedMemory: string | null;
  } {
    let totalConnections = 0;
    let totalCentrality = 0;
    let mostConnectedId: string | null = null;
    let maxCentrality = 0;

    this.memoryGraph.forEach((node, nodeId) => {
      totalConnections += node.connections.size;
      totalCentrality += node.centrality;

      if (node.centrality > maxCentrality) {
        maxCentrality = node.centrality;
        mostConnectedId = nodeId;
      }
    });

    return {
      totalMemories: this.memoryGraph.size,
      totalConnections: totalConnections / 2, // divide by 2 since connections are bidirectional
      averageCentrality: this.memoryGraph.size > 0 ? totalCentrality / this.memoryGraph.size : 0,
      mostConnectedMemory: mostConnectedId
    };
  }
}

/**
 * Factory function to create a fuzzy memory system
 */
export function createFuzzyMemorySystem(): FuzzyMemorySystem {
  return new FuzzyMemorySystem();
}