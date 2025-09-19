import { useState, useEffect, useCallback } from 'react';
import { characterService, Character } from '../services/characterService';

interface UseCharacterReturn {
  character: Character | null;
  loading: boolean;
  error: string | null;
  fetchCharacter: (id: string) => Promise<void>;
  updateCharacter: (data: Partial<Character>) => Promise<Character>;
  deleteCharacter: () => Promise<void>;
  clearError: () => void;
}

export const useCharacter = (characterId?: string): UseCharacterReturn => {
  const [character, setCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const fetchCharacter = useCallback(async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await characterService.getCharacter(id);
      setCharacter(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch character');
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCharacter = useCallback(async (data: Partial<Character>): Promise<Character> => {
    if (!character) {
      throw new Error('No character loaded');
    }

    try {
      setError(null);
      const updatedCharacter = await characterService.updateCharacter(character.id, data);
      setCharacter(updatedCharacter);
      return updatedCharacter;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to update character';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, [character]);

  const deleteCharacter = useCallback(async (): Promise<void> => {
    if (!character) {
      throw new Error('No character loaded');
    }

    try {
      setError(null);
      await characterService.deleteCharacter(character.id);
      setCharacter(null);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to delete character';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, [character]);

  // Auto-fetch character if ID is provided
  useEffect(() => {
    if (characterId) {
      fetchCharacter(characterId);
    }
  }, [characterId, fetchCharacter]);

  return {
    character,
    loading,
    error,
    fetchCharacter,
    updateCharacter,
    deleteCharacter,
    clearError,
  };
};