import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCharacters } from '../hooks/useCharacters';
import { Character } from '../services/characterService';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const CharacterListPage: React.FC = () => {
  const { characters, loading, error, deleteCharacter } = useCharacters();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'age' | 'created'>('name');
  const [selectedCharacters, setSelectedCharacters] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    gender: '',
    ageRange: { min: '', max: '' },
    traits: [] as string[],
    build: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const charactersPerPage = 12;

  // Filter and search logic
  const baseFilteredCharacters = characters?.filter(character => {
    // Search term filter
    const matchesSearch = character.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      character.personality?.values?.some(value =>
        value.toLowerCase().includes(searchTerm.toLowerCase())
      );

    // Gender filter
    const matchesGender = !filters.gender || character.gender === filters.gender;

    // Age range filter
    const matchesAge = (!filters.ageRange.min || character.age >= parseInt(filters.ageRange.min)) &&
      (!filters.ageRange.max || character.age <= parseInt(filters.ageRange.max));

    // Build filter
    const matchesBuild = !filters.build || character.physical?.build === filters.build;

    // Traits filter
    const matchesTraits = filters.traits.length === 0 ||
      filters.traits.some(trait =>
        character.personality?.traits?.[trait] !== undefined
      );

    return matchesSearch && matchesGender && matchesAge && matchesBuild && matchesTraits;
  }) || [];

  const sortedCharacters = [...baseFilteredCharacters].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'age':
        return b.age - a.age;
      case 'created':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      default:
        return 0;
    }
  });

  // Pagination
  const totalPages = Math.ceil(sortedCharacters.length / charactersPerPage);
  const paginatedCharacters = sortedCharacters.slice(
    (currentPage - 1) * charactersPerPage,
    currentPage * charactersPerPage
  );

  // Selection handlers
  const handleSelectCharacter = (characterId: string) => {
    const newSelected = new Set(selectedCharacters);
    if (newSelected.has(characterId)) {
      newSelected.delete(characterId);
    } else {
      newSelected.add(characterId);
    }
    setSelectedCharacters(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedCharacters.size === paginatedCharacters.length) {
      setSelectedCharacters(new Set());
    } else {
      setSelectedCharacters(new Set(paginatedCharacters.map(c => c.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Delete ${selectedCharacters.size} selected characters?`)) {
      const selectedArray = Array.from(selectedCharacters);
      for (const id of selectedArray) {
        await deleteCharacter(id);
      }
      setSelectedCharacters(new Set());
    }
  };

  const clearFilters = () => {
    setFilters({
      gender: '',
      ageRange: { min: '', max: '' },
      traits: [],
      build: '',
    });
    setSearchTerm('');
    setCurrentPage(1);
  };

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading your characters..." fullScreen />;
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Your Characters</h1>
            <p className="mt-2 text-gray-600">
              Manage and chat with your AI characters.
            </p>
          </div>
          <Link
            to="/characters/create"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <span className="mr-2">➕</span>
            Create Character
          </Link>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search characters..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          <div className="sm:w-48">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'age' | 'created')}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="name">Sort by Name</option>
              <option value="age">Sort by Age</option>
              <option value="created">Sort by Created</option>
            </select>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Filters {showFilters ? '▼' : '▶'}
          </button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="bg-gray-50 p-4 rounded-lg border">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  <option value="">All Genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Age Range</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.ageRange.min}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      ageRange: { ...prev.ageRange, min: e.target.value }
                    }))}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.ageRange.max}
                    onChange={(e) => setFilters(prev => ({
                      ...prev,
                      ageRange: { ...prev.ageRange, max: e.target.value }
                    }))}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Build</label>
                <select
                  value={filters.build}
                  onChange={(e) => setFilters(prev => ({ ...prev, build: e.target.value }))}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  <option value="">All Builds</option>
                  <option value="slender">Slender</option>
                  <option value="athletic">Athletic</option>
                  <option value="average">Average</option>
                  <option value="stocky">Stocky</option>
                  <option value="heavy">Heavy</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Clear Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Actions */}
        {selectedCharacters.size > 0 && (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-800">
                {selectedCharacters.size} character{selectedCharacters.size !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleBulkDelete}
                  className="inline-flex items-center px-3 py-1 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Delete Selected
                </button>
                <button
                  onClick={() => setSelectedCharacters(new Set())}
                  className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <ErrorMessage
          message="Failed to load characters"
          className="mb-6"
        />
      )}

      {/* Characters Grid */}
      {!characters || characters.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">👤</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No characters yet</h3>
          <p className="text-gray-500 mb-6">
            Create your first AI character to start having conversations.
          </p>
          <Link
            to="/characters/create"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            Create Character
          </Link>
        </div>
      ) : (
        <div>
          {/* Select All Checkbox */}
          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              checked={selectedCharacters.size === paginatedCharacters.length && paginatedCharacters.length > 0}
              onChange={handleSelectAll}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label className="ml-2 text-sm text-gray-700">
              Select all ({paginatedCharacters.length} characters)
            </label>
          </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedCharacters.map((character) => (
            <div key={character.id} className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow">
              <div className="p-6">
                {/* Character Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedCharacters.has(character.id)}
                      onChange={() => handleSelectCharacter(character.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-3"
                    />
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium text-lg">
                        {character.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium text-gray-900">{character.name}</h3>
                      <p className="text-sm text-gray-500">
                        {character.age} years old • {character.gender}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Character Details */}
                <div className="space-y-3 mb-4">
                  <div>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {character.personality?.values?.join(', ') || 'No description available'}
                    </p>
                  </div>

                  {/* Physical Stats */}
                  <div className="flex items-center text-sm text-gray-500">
                    <span className="mr-4">📏 {character.physical?.height}cm</span>
                    <span className="mr-4">⚖️ {character.physical?.weight}kg</span>
                    <span>💪 {character.physical?.build}</span>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <span>{character.memories?.length || 0} memories</span>
                  <span>{character.relationships?.length || 0} relationships</span>
                </div>

                {/* Actions */}
                <div className="flex space-x-2">
                  <Link
                    to={`/characters/${character.id}`}
                    className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Chat
                  </Link>
                  <button className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                    ⋯
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((currentPage - 1) * charactersPerPage) + 1} to {Math.min(currentPage * charactersPerPage, sortedCharacters.length)} of {sortedCharacters.length} characters
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Stats Footer */}
      {characters && characters.length > 0 && (
        <div className="mt-8 bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Collection Stats</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{characters.length}</div>
              <div className="text-sm text-gray-500">Total Characters</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {characters.reduce((sum, char) => sum + (char.memories?.length || 0), 0)}
              </div>
              <div className="text-sm text-gray-500">Total Memories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {characters.reduce((sum, char) => sum + (char.relationships?.length || 0), 0)}
              </div>
              <div className="text-sm text-gray-500">Total Relationships</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharacterListPage;