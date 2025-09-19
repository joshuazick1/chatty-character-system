import { apiClient } from './apiClient';

export interface Personality {
  traits: Record<string, number>;
  values: string[];
  motivations: string[];
  fears: string[];
  goals: string[];
}

export interface PhysicalAttributes {
  height: number;
  weight: number;
  build: string;
  hair: {
    color: string;
    style: string;
    length: string;
  };
  eyes: {
    color: string;
    shape: string;
  };
  skin: {
    tone: string;
    type: string;
  };
  measurements?: {
    chest?: number;
    waist?: number;
    hips?: number;
  };
  health: {
    overall: number;
    conditions: string[];
    fitness: number;
    energy: number;
  };
  injuries: Array<{
    type: string;
    severity: number;
    location: string;
    description: string;
    healed: boolean;
  }>;
  adaptations: string[];
  functionalCapabilities: {
    mobility: number;
    strength: number;
    dexterity: number;
    endurance: number;
    sensory: number;
    limitations: string[];
    adaptations: string[];
  };
}

export interface Memory {
  id: string;
  type: string;
  content: string;
  emotionalImpact: number;
  importance: number;
  timestamp: string;
  tags: string[];
  relatedMemories: string[];
}

export interface Relationship {
  id: string;
  characterId: string;
  type: string;
  strength: number;
  trust: number;
  lastInteraction: string;
  history: Array<{
    type: string;
    description: string;
    impact: number;
    timestamp: string;
  }>;
}

export interface Character {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: string;
  personality: Personality;
  physical: PhysicalAttributes;
  memories: Memory[];
  relationships: Relationship[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCharacterData {
  name: string;
  age: number;
  gender: string;
  personality: Personality;
  physical: PhysicalAttributes;
  relationships?: Relationship[];
}

class CharacterService {
  async getCharacters(): Promise<Character[]> {
    try {
      const response = await apiClient.get('/api/characters');
      return (response.data as any).data || [];
    } catch (error: any) {
      console.error('Failed to fetch characters:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch characters');
    }
  }

  async getCharacter(id: string): Promise<Character> {
    try {
      const response = await apiClient.get(`/api/characters/${id}`);
      return (response.data as any).data;
    } catch (error: any) {
      console.error('Failed to fetch character:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch character');
    }
  }

  async createCharacter(characterData: any): Promise<Character> {
    try {
      const response = await apiClient.post('/api/characters/create', characterData);
      return (response.data as any).data;
    } catch (error: any) {
      console.error('Failed to create character:', error);
      throw new Error(error.response?.data?.error || 'Failed to create character');
    }
  }

  async updateCharacter(id: string, characterData: Partial<CreateCharacterData>): Promise<Character> {
    try {
      const response = await apiClient.put(`/api/characters/${id}`, characterData);
      return (response.data as any).data;
    } catch (error: any) {
      console.error('Failed to update character:', error);
      throw new Error(error.response?.data?.error || 'Failed to update character');
    }
  }

  async deleteCharacter(id: string): Promise<void> {
    try {
      await apiClient.delete(`/api/characters/${id}`);
    } catch (error: any) {
      console.error('Failed to delete character:', error);
      throw new Error(error.response?.data?.error || 'Failed to delete character');
    }
  }
}

export const characterService = new CharacterService();

// Legacy interface for backward compatibility with existing form
export interface LegacyCreateCharacterData {
  name: string;
  age: number;
  gender: string;
  occupation: string;
  personality: string;
  background: string;
  physical: {
    height: number;
    weight: number;
    hairColor: string;
    eyeColor: string;
    skinTone: string;
    build: string;
  };
  psychological: {
    traits: string[];
    motivations: string[];
    fears: string[];
    quirks: string[];
  };
  relationships: Array<{
    name: string;
    type: string;
    description: string;
  }>;
  health: {
    conditions: string[];
    injuries: string[];
    allergies: string[];
  };
  skills: string[];
  [key: string]: any; // Index signature for dynamic access
}