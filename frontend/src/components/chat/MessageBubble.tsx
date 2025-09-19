import React from 'react';
import { ChatMessage } from '../../services/chatService';

interface MessageBubbleProps {
  message: ChatMessage;
  isUser: boolean;
  showTimestamp?: boolean;
  showMetadata?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isUser,
  showTimestamp = true,
  showMetadata = false
}) => {
  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case 'action':
        return '🎭';
      case 'thought':
        return '💭';
      case 'memory':
        return '🧠';
      case 'emotion':
        return '❤️';
      case 'decision':
        return '🤔';
      default:
        return null;
    }
  };

  const getMessageTypeLabel = (type: string) => {
    switch (type) {
      case 'action':
        return 'Action';
      case 'thought':
        return 'Thought';
      case 'memory':
        return 'Memory';
      case 'emotion':
        return 'Emotion';
      case 'decision':
        return 'Decision';
      default:
        return '';
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMetadata = () => {
    if (!showMetadata || !message.metadata) return null;

    const { confidence, tokensUsed, processingTime, personalityInfluence } = message.metadata;

    return (
      <div className="mt-2 text-xs text-gray-400 space-y-1">
        {confidence && (
          <div>Confidence: {(confidence * 100).toFixed(1)}%</div>
        )}
        {tokensUsed && (
          <div>Tokens: {tokensUsed}</div>
        )}
        {processingTime && (
          <div>Processing: {processingTime}ms</div>
        )}
        {personalityInfluence && Object.keys(personalityInfluence).length > 0 && (
          <div>
            Personality: {Object.entries(personalityInfluence)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 2)
              .map(([trait, influence]) => `${trait}(${(influence * 100).toFixed(0)}%)`)
              .join(', ')}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`flex mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md xl:max-w-lg ${isUser ? 'order-2' : 'order-1'}`}>
        {/* Message Type Indicator */}
        {message.messageType !== 'text' && (
          <div className={`flex items-center mb-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-xs text-gray-500 mr-1">
              {getMessageTypeLabel(message.messageType)}
            </span>
            <span className="text-sm">{getMessageTypeIcon(message.messageType)}</span>
          </div>
        )}

        {/* Message Bubble */}
        <div
          className={`relative px-4 py-3 rounded-2xl shadow-sm ${
            isUser
              ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-br-md'
              : message.messageType === 'text'
                ? 'bg-white text-gray-900 border border-gray-200 rounded-bl-md'
                : message.messageType === 'thought'
                  ? 'bg-yellow-50 text-gray-800 border border-yellow-200 rounded-bl-md'
                  : message.messageType === 'memory'
                    ? 'bg-purple-50 text-gray-800 border border-purple-200 rounded-bl-md'
                    : message.messageType === 'emotion'
                      ? 'bg-pink-50 text-gray-800 border border-pink-200 rounded-bl-md'
                      : message.messageType === 'decision'
                        ? 'bg-green-50 text-gray-800 border border-green-200 rounded-bl-md'
                        : message.messageType === 'action'
                          ? 'bg-orange-50 text-gray-800 border border-orange-200 rounded-bl-md'
                          : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md'
          }`}
        >
          {/* Message Content */}
          <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </div>

          {/* Timestamp */}
          {showTimestamp && (
            <div className={`text-xs mt-2 ${
              isUser ? 'text-blue-100' : 'text-gray-500'
            }`}>
              {formatTimestamp(message.timestamp)}
            </div>
          )}

          {/* Metadata */}
          {renderMetadata()}
        </div>

        {/* Message Tail */}
        <div className={`w-0 h-0 ${isUser ? 'order-1 mr-2' : 'order-2 ml-2'}`}>
          <div className={`w-3 h-3 transform rotate-45 ${
            isUser
              ? 'bg-gradient-to-br from-blue-500 to-blue-600 -translate-x-1 translate-y-1'
              : message.messageType === 'text'
                ? 'bg-white border-r border-b border-gray-200 -translate-x-1 -translate-y-1'
                : message.messageType === 'thought'
                  ? 'bg-yellow-50 border-r border-b border-yellow-200 -translate-x-1 -translate-y-1'
                  : message.messageType === 'memory'
                    ? 'bg-purple-50 border-r border-b border-purple-200 -translate-x-1 -translate-y-1'
                    : message.messageType === 'emotion'
                      ? 'bg-pink-50 border-r border-b border-pink-200 -translate-x-1 -translate-y-1'
                      : message.messageType === 'decision'
                        ? 'bg-green-50 border-r border-b border-green-200 -translate-x-1 -translate-y-1'
                        : message.messageType === 'action'
                          ? 'bg-orange-50 border-r border-b border-orange-200 -translate-x-1 -translate-y-1'
                          : 'bg-white border-r border-b border-gray-200 -translate-x-1 -translate-y-1'
          }`} />
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;