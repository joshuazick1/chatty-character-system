import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Character } from '../../services/characterService';

interface ChatHeaderProps {
  character: Character;
  conversationTitle?: string;
  messageCount?: number;
  isOnline?: boolean;
  onBack?: () => void;
  showBackButton?: boolean;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  character,
  conversationTitle,
  messageCount = 0,
  isOnline = true,
  onBack,
  showBackButton = true
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/characters');
    }
  };

  const getTopPersonalityTraits = () => {
    if (!character.personality?.traits) return [];

    return Object.entries(character.personality.traits)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 2)
      .map(([trait, value]) => ({
        trait: trait.charAt(0).toUpperCase() + trait.slice(1),
        value: Math.round(value * 100)
      }));
  };

  const topTraits = getTopPersonalityTraits();

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
      <div className="flex items-center justify-between">
        {/* Left Section - Character Info */}
        <div className="flex items-center space-x-4">
          {/* Back Button */}
          {showBackButton && (
            <button
              onClick={handleBack}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Go back"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}

          {/* Character Avatar */}
          <div className="relative">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-lg">
                {character.name.charAt(0).toUpperCase()}
              </span>
            </div>

            {/* Online Status Indicator */}
            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
              isOnline ? 'bg-green-400' : 'bg-gray-400'
            }`}>
              {isOnline && (
                <div className="w-full h-full rounded-full bg-green-400 animate-pulse"></div>
              )}
            </div>
          </div>

          {/* Character Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-semibold text-gray-900 truncate">
                {character.name}
              </h2>
              {character.age && (
                <span className="text-sm text-gray-500">
                  ({character.age} {character.gender})
                </span>
              )}
            </div>

            {/* Personality Traits */}
            {topTraits.length > 0 && (
              <div className="flex items-center space-x-2 mt-1">
                <div className="flex space-x-1">
                  {topTraits.map(({ trait, value }) => (
                    <span
                      key={trait}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {trait} {value}%
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation Info */}
            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
              {conversationTitle && (
                <span className="truncate max-w-xs">{conversationTitle}</span>
              )}
              <span>{messageCount} messages</span>
              {isOnline ? (
                <span className="flex items-center text-green-600">
                  <div className="w-2 h-2 bg-green-400 rounded-full mr-1"></div>
                  Online
                </span>
              ) : (
                <span className="flex items-center text-gray-400">
                  <div className="w-2 h-2 bg-gray-400 rounded-full mr-1"></div>
                  Offline
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center space-x-2">
          {/* Settings Button */}
          <button
            className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Chat settings"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
            </svg>
          </button>

          {/* Close Button */}
          <button
            onClick={handleBack}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label="Close chat"
          >
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatHeader;