import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCharacters } from '../hooks/useCharacters';
import { useAuth } from '../contexts/AuthContext';
import { chatService, Conversation, ChatMessage } from '../services/chatService';
import { Character } from '../services/characterService';
import { ChatContainer } from '../components/chat';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const ChatPage: React.FC = () => {
  const { characterId } = useParams<{ characterId: string }>();
  const navigate = useNavigate();
  const { characters, loading: charactersLoading } = useCharacters();
  const { user, isAuthenticated } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const character = characters.find(c => c.id === characterId);

  const loadConversationHistory = useCallback(async () => {
    if (!character || !characterId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Try to get existing conversation
      let currentConversation = await chatService.getConversation(characterId);

      if (!currentConversation) {
        // Create new conversation if none exists
        currentConversation = await chatService.createConversation(characterId, `Chat with ${character.name}`);
      }

      setConversation(currentConversation);

      // Load conversation messages
      if (currentConversation.id) {
        const conversationMessages = await chatService.getConversationMessages(currentConversation.id);

        if (conversationMessages.length === 0) {
          // Add welcome message if no messages exist
          const welcomeMessage: ChatMessage = {
            id: 'welcome',
            conversationId: currentConversation.id,
            characterId,
            userId: user?.id || 'user',
            content: `Hello! I'm ${character.name}. It's wonderful to meet you. How are you doing today?`,
            sender: 'character',
            messageType: 'text',
            timestamp: new Date(),
            context: undefined,
            metadata: undefined
          };
          setMessages([welcomeMessage]);
        } else {
          setMessages(conversationMessages);
        }
      }
    } catch (err) {
      setError('Failed to load conversation history');
      console.error('Error loading conversation:', err);
    } finally {
      setIsLoading(false);
    }
  }, [character, characterId]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!characterId || !character) {
      navigate('/characters');
      return;
    }

    // Load conversation history
    loadConversationHistory();
  }, [characterId, character, navigate, loadConversationHistory, isAuthenticated]);

  const handleSendMessage = useCallback(async (message: string) => {
    if (!character || !characterId) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      conversationId: conversation?.id || '',
      characterId,
      userId: user?.id || 'user',
      content: message,
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: undefined,
      metadata: undefined
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    setError(null);

    try {
      // Send message to AI service
      const response = await chatService.sendMessage({
        characterId,
        message,
        conversationId: conversation?.id
      });

      // Update conversation if it was newly created
      if (response.conversation && !conversation) {
        setConversation(response.conversation);
      }

      // Add AI response if available
      if (response.aiResponse) {
        setMessages(prev => [...prev, response.aiResponse!]);
      }
    } catch (err) {
      // Fallback to simulated response if AI service fails
      console.warn('AI service failed, using fallback response:', err);
      setTimeout(() => {
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          conversationId: conversation?.id || '',
          characterId,
          userId: user?.id || 'user',
          content: generateFallbackResponse(message, character),
          sender: 'character',
          messageType: 'text',
          timestamp: new Date(),
          context: undefined,
          metadata: undefined
        };
        setMessages(prev => [...prev, aiResponse]);
      }, 1000);
    } finally {
      setIsTyping(false);
    }
  }, [character, characterId, conversation, user]);

  const generateFallbackResponse = (userMessage: string, character: Character): string => {
    // Fallback response generation when AI service is unavailable
    const personalityValues = character.personality?.values || [];
    const responses = [
      `That's interesting! As someone who values ${personalityValues[0] || 'curiosity'}, I find that fascinating.`,
      `I understand what you mean. ${personalityValues[1] || 'Empathy'} is important to me too.`,
      `Tell me more about that. I'm genuinely interested in hearing your thoughts.`,
      `That's a great point! I appreciate you sharing that with me.`,
      `I can see why you'd feel that way. How has that experience shaped your perspective?`
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleBack = useCallback(() => {
    navigate('/characters');
  }, [navigate]);

  if (charactersLoading || !isAuthenticated) {
    return <LoadingSpinner size="lg" message="Loading..." fullScreen />;
  }

  if (!character) {
    return (
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <ErrorMessage
          message="Character not found"
          onRetry={() => navigate('/characters')}
          retryText="Back to Characters"
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
      <ChatContainer
        character={character}
        conversation={conversation || undefined}
        messages={messages}
        isLoading={isLoading}
        error={error}
        onSendMessage={handleSendMessage}
        onBack={handleBack}
      />
    </div>
  );
};

export default ChatPage;