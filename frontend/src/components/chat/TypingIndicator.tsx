import React from 'react';

interface TypingIndicatorProps {
  characterName: string;
  isVisible: boolean;
  customMessage?: string;
}

const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  characterName,
  isVisible,
  customMessage
}) => {
  if (!isVisible) return null;

  return (
    <div className="flex justify-start mb-4">
      <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm max-w-xs">
        <div className="flex items-center space-x-3">
          {/* Avatar */}
          <div className="w-8 h-8 bg-gradient-to-br from-gray-300 to-gray-400 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs text-gray-600 font-medium">
              {characterName.charAt(0).toUpperCase()}
            </span>
          </div>

          {/* Typing Animation */}
          <div className="flex items-center space-x-1">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
            <span className="text-sm text-gray-600 ml-2">
              {customMessage || `${characterName} is typing...`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;