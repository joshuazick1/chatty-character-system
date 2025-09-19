import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../../services/chatService';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

interface MessageListProps {
  messages: ChatMessage[];
  characterName: string;
  isTyping?: boolean;
  showTimestamps?: boolean;
  showMetadata?: boolean;
  autoScroll?: boolean;
  className?: string;
}

const MessageList: React.FC<MessageListProps> = ({
  messages,
  characterName,
  isTyping = false,
  showTimestamps = true,
  showMetadata = false,
  autoScroll = true,
  className = ''
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'end'
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Group messages by date for better organization
  const groupMessagesByDate = (messages: ChatMessage[]) => {
    const groups: { [date: string]: ChatMessage[] } = {};

    messages.forEach(message => {
      const date = new Date(message.timestamp).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(message);
    });

    return groups;
  };

  const messageGroups = groupMessagesByDate(messages);

  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex-1 overflow-y-auto px-6 py-4 space-y-6 ${className}`}
      style={{ maxHeight: 'calc(100vh - 200px)' }}
    >
      {Object.entries(messageGroups).map(([date, dateMessages]) => (
        <div key={date} className="space-y-4">
          {/* Date Header */}
          <div className="flex items-center justify-center">
            <div className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
              {formatDateHeader(date)}
            </div>
          </div>

          {/* Messages for this date */}
          <div className="space-y-2">
            {dateMessages.map((message, index) => {
              const isUser = message.sender === 'user';
              const showTimestamp = showTimestamps && (
                index === 0 ||
                new Date(message.timestamp).getTime() - new Date(dateMessages[index - 1].timestamp).getTime() > 300000 // 5 minutes
              );

              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isUser={isUser}
                  showTimestamp={showTimestamp}
                  showMetadata={showMetadata}
                />
              );
            })}
          </div>
        </div>
      ))}

      {/* Typing Indicator */}
      <TypingIndicator
        characterName={characterName}
        isVisible={isTyping}
      />

      {/* Scroll Anchor */}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;