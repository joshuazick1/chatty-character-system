import { useState, useEffect, useCallback } from 'react';
import { characterService, Character, CreateCharacterData } from '../services/characterService';

interface UseCharactersReturn {
  characters: Character[];
  loading: boolean;
  error: string | null;
  fetchCharacters: () => Promise<void>;
  createCharacter: (data: any) => Promise<Character>;
  updateCharacter: (id: string, data: Partial<CreateCharacterData>) => Promise<Character>;
  deleteCharacter: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useCharacters = (): UseCharactersReturn => {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const fetchCharacters = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await characterService.getCharacters();
      setCharacters(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch characters');
    } finally {
      setLoading(false);
    }
  }, []);

  const createCharacter = useCallback(async (data: any): Promise<Character> => {
    try {
      setError(null);
      const newCharacter = await characterService.createCharacter(data);
      setCharacters(prev => [newCharacter, ...prev]);
      return newCharacter;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to create character';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  const updateCharacter = useCallback(async (id: string, data: Partial<CreateCharacterData>): Promise<Character> => {
    try {
      setError(null);
      const updatedCharacter = await characterService.updateCharacter(id, data);
      setCharacters(prev =>
        prev.map(char => char.id === id ? updatedCharacter : char)
      );
      return updatedCharacter;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to update character';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  const deleteCharacter = useCallback(async (id: string): Promise<void> => {
    try {
      setError(null);
      await characterService.deleteCharacter(id);
      setCharacters(prev => prev.filter(char => char.id !== id));
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to delete character';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  // Auto-fetch characters on mount
  useEffect(() => {
    fetchCharacters();
  }, [fetchCharacters]);

  return {
    characters,
    loading,
    error,
    fetchCharacters,
    createCharacter,
    updateCharacter,
    deleteCharacter,
    clearError,
  };
};