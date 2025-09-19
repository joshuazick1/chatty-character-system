const { MessageSanitizer } = require('./dist/services/MessageSanitizer.js');

const sanitizer = new MessageSanitizer();
const input = 'Hello w̶o̶r̶l̶d̶!'; // Using combining characters
console.log('Input:', JSON.stringify(input));
console.log('Input length:', input.length);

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

const result = sanitizer.sanitizeMessage(message, { normalizeUnicode: true });
console.log('Output:', JSON.stringify(result.sanitizedContent));
console.log('Output length:', result.sanitizedContent.length);
console.log('Changed:', result.sanitizedContent !== input);
console.log('Changes:', result.changes);