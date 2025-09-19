import React, { useState, useEffect, useCallback } from 'react';
import { ChatMessage, Conversation } from '../../services/chatService';
import { Character } from '../../services/characterService';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import LoadingSpinner from '../LoadingSpinner';
import ErrorMessage from '../ErrorMessage';

interface ChatContainerProps {
  character: Character;
  conversation?: Conversation;
  messages: ChatMessage[];
  isLoading?: boolean;
  error?: string | null;
  onSendMessage: (message: string) => Promise<void>;
  onLoadMoreMessages?: () => Promise<void>;
  onBack?: () => void;
  className?: string;
}

const ChatContainer: React.FC<ChatContainerProps> = ({
  character,
  conversation,
  messages,
  isLoading = false,
  error = null,
  onSendMessage,
  onLoadMoreMessages,
  onBack,
  className = ''
}) => {
  const [isTyping, setIsTyping] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Simulate online status (in real app, this would come from WebSocket or API)
  useEffect(() => {
    const interval = setInterval(() => {
      setIsOnline(Math.random() > 0.1); // 90% chance of being online
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const handleSendMessage = useCallback(async (message: string) => {
    setIsTyping(true);
    try {
      await onSendMessage(message);
    } finally {
      setIsTyping(false);
    }
  }, [onSendMessage]);

  const handleTypingStart = useCallback(() => {
    // Could emit typing start event to other users
  }, []);

  const handleTypingStop = useCallback(() => {
    // Could emit typing stop event to other users
  }, []);

  const toggleMetadata = useCallback(() => {
    setShowMetadata(prev => !prev);
  }, []);

  if (isLoading && messages.length === 0) {
    return (
      <div className={`bg-white shadow rounded-lg h-[600px] flex items-center justify-center ${className}`}>
        <LoadingSpinner size="lg" message={`Loading conversation with ${character.name}...`} />
      </div>
    );
  }

  return (
    <div className={`bg-white shadow rounded-lg h-[600px] flex flex-col overflow-hidden ${className}`}>
      {/* Chat Header */}
      <ChatHeader
        character={character}
        conversationTitle={conversation?.title}
        messageCount={messages.length}
        isOnline={isOnline}
        onBack={onBack}
        showBackButton={!!onBack}
      />

      {/* Messages Area */}
      <div className="flex-1 flex flex-col min-h-0">
        {error && (
          <div className="px-6 py-2 border-b border-red-200 bg-red-50">
            <ErrorMessage
              message={error}
              onRetry={() => window.location.reload()}
              retryText="Reload Chat"
            />
          </div>
        )}

        <MessageList
          messages={messages}
          characterName={character.name}
          isTyping={isTyping}
          showTimestamps={true}
          showMetadata={showMetadata}
          autoScroll={true}
        />

        {/* Load More Messages Button */}
        {onLoadMoreMessages && messages.length > 0 && (
          <div className="px-6 py-2 border-t border-gray-100 bg-gray-50">
            <button
              onClick={onLoadMoreMessages}
              disabled={isLoading}
              className="w-full text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400 disabled:cursor-not-allowed font-medium"
            >
              {isLoading ? 'Loading...' : 'Load Earlier Messages'}
            </button>
          </div>
        )}
      </div>

      {/* Message Input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        placeholder={`Message ${character.name}...`}
        disabled={isTyping || !!error}
        maxLength={1000}
        showCharacterCount={true}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
      />

      {/* Debug Panel (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="border-t border-gray-200 bg-gray-50 px-4 py-2">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-4">
              <span>Messages: {messages.length}</span>
              <span>Typing: {isTyping ? 'Yes' : 'No'}</span>
              <span>Online: {isOnline ? 'Yes' : 'No'}</span>
            </div>
            <button
              onClick={toggleMetadata}
              className="text-blue-600 hover:text-blue-800 underline"
            >
              {showMetadata ? 'Hide' : 'Show'} Metadata
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatContainer;