const { MessageProcessor } = require('./src/services/MessageProcessor');

// Test the AI service behavior
async function testAIService() {
  console.log('Testing AI service...');
  
  const mockMessage = {
    id: 'msg-1',
    content: 'Hello',
    author: 'user1',
    timestamp: Date.now(),
    type: 'text',
    reactions: [],
    isEdited: false,
    priority: 'normal',
    metadata: {}
  };
  
  const mockCharacter = {
    id: 'char1',
    name: 'TestBot',
    personality: { traits: { openness: 0.8 } },
    messageHistory: [],
    isOnline: true
  };
  
  const mockConversation = {
    id: 'conv1',
    participants: ['user1', 'char1'],
    messages: [],
    metadata: {},
    settings: {}
  };
  
  try {
    const processor = new MessageProcessor();
    const result = await processor.processMessage(mockMessage, mockCharacter, mockConversation, [], {
      validate: true,
      sanitize: true,
      route: true,
      fallbackOnError: false
    });
    
    console.log('Success:', result.success);
    console.log('Errors:', result.errors);
    console.log('AI Response:', result.aiResponse);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAIService();
