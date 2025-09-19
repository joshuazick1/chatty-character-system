import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCharacters } from '../hooks/useCharacters';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { characters, loading: charactersLoading, error: charactersError, fetchCharacters } = useCharacters();
  const [stats, setStats] = useState({
    totalCharacters: 0,
    recentActivity: 0,
    accountAge: 0
  });

  useEffect(() => {
    if (characters) {
      setStats({
        totalCharacters: characters.length,
        recentActivity: characters.reduce((sum, char) => sum + (char.memories?.length || 0), 0),
        accountAge: user?.createdAt ? Math.floor((Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 0
      });
    }
  }, [characters, user]);

  if (charactersLoading) {
    return <LoadingSpinner size="lg" message="Loading your dashboard..." fullScreen />;
  }

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.username}!
        </h1>
        <p className="mt-2 text-gray-600">
          Manage your characters and continue your conversations.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">👥</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Characters
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalCharacters}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">💬</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Memories
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.recentActivity}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                  <span className="text-white text-sm font-medium">📅</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Account Age
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.accountAge} days
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Quick Actions</h2>
        </div>
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              to="/characters/create"
              className="relative block w-full bg-white rounded-lg p-6 ring-1 ring-gray-900/5 hover:ring-gray-900/10 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">➕</span>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">Create Character</h3>
                  <p className="text-sm text-gray-500">Start a new AI character with custom traits</p>
                </div>
              </div>
            </Link>

            <Link
              to="/characters"
              className="relative block w-full bg-white rounded-lg p-6 ring-1 ring-gray-900/5 hover:ring-gray-900/10 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">👥</span>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">View Characters</h3>
                  <p className="text-sm text-gray-500">Manage and chat with your characters</p>
                </div>
              </div>
            </Link>

            <Link
              to="/profile"
              className="relative block w-full bg-white rounded-lg p-6 ring-1 ring-gray-900/5 hover:ring-gray-900/10 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-lg">⚙️</span>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-gray-900">Profile Settings</h3>
                  <p className="text-sm text-gray-500">Update your account and preferences</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Characters */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-gray-900">Your Characters</h2>
            <Link
              to="/characters"
              className="text-sm text-blue-600 hover:text-blue-500"
            >
              View all →
            </Link>
          </div>
        </div>
        <div className="px-6 py-4">
          {charactersError && (
            <ErrorMessage
              message="Failed to load characters"
              onRetry={fetchCharacters}
              className="mb-4"
            />
          )}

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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {characters.slice(0, 6).map((character) => (
                <div key={character.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                      <span className="text-white font-medium">
                        {character.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-gray-900">{character.name}</h3>
                      <p className="text-xs text-gray-500">
                        {character.age} years old • {character.gender}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {character.personality?.values?.join(', ') || 'No description available'}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{character.memories?.length || 0} memories</span>
                    <Link
                      to={`/characters/${character.id}`}
                      className="text-blue-600 hover:text-blue-500"
                    >
                      Chat →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;