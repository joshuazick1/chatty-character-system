const { MessageSanitizer } = require('./dist/services/MessageSanitizer.js');

const sanitizer = new MessageSanitizer();
const input = 'Hello <script>alert("xss")</script> world!';
console.log('Input:', JSON.stringify(input));

const message = {
  id: 'test',
  content: input,
  sender: 'user',
  characterId: 'char-1',
  conversationId: 'conv-1',
  messageType: 'text',
  timestamp: new Date(),
  userId: 'user-1'
};

const result = sanitizer.sanitizeMessage(message);
console.log('Output:', JSON.stringify(result.sanitizedContent));
console.log('Changes:', result.changes);