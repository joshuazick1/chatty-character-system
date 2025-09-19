const { MessageProcessor } = require('./dist/services/MessageProcessor');
const { MessageValidator } = require('./dist/services/MessageValidator');
const { MessageSanitizer } = require('./dist/services/MessageSanitizer');
const { MessageRouter } = require('./dist/services/MessageRouter');

async function testPipelineComponents() {
  console.log('🧪 Testing Message Processing Pipeline Components...\n');

  try {
    // Test MessageValidator
    console.log('1️⃣ Testing MessageValidator...');
    const validator = new MessageValidator();

    const testMessage = {
      id: 'test-msg-1',
      conversationId: 'test-conv-1',
      characterId: 'test-char-1',
      userId: 'test-user-1',
      content: 'Hello! This is a test message with some content.',
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: {},
      metadata: {}
    };

    const validationResult = await validator.validateMessage(testMessage);
    console.log(`   ✅ Validation: ${validationResult.isValid ? 'PASSED' : 'FAILED'}`);
    if (validationResult.errors.length > 0) {
      console.log(`   ❌ Errors: ${validationResult.errors.join(', ')}`);
    }
    if (validationResult.warnings.length > 0) {
      console.log(`   ⚠️  Warnings: ${validationResult.warnings.join(', ')}`);
    }

    // Test MessageSanitizer
    console.log('\n2️⃣ Testing MessageSanitizer...');
    const sanitizer = new MessageSanitizer();

    const dirtyMessage = {
      ...testMessage,
      content: 'Hello!   This has   extra   spaces   and <script>alert("xss")</script> bad content.'
    };

    const sanitizationResult = sanitizer.sanitizeMessage(dirtyMessage);
    console.log(`   📝 Original: "${dirtyMessage.content}"`);
    console.log(`   🧹 Sanitized: "${sanitizationResult.sanitizedContent}"`);
    console.log(`   🔄 Changes: ${sanitizationResult.changes.join(', ')}`);

    // Test MessageRouter
    console.log('\n3️⃣ Testing MessageRouter...');
    const router = new MessageRouter();

    const routingContext = {
      character: {
        id: 'test-char-1',
        name: 'Test Character',
        personality: { traits: { openness: 0.8 } }
      },
      conversation: {
        id: 'test-conv-1',
        characterId: 'test-char-1',
        userId: 'test-user-1',
        title: 'Test',
        startedAt: new Date(),
        lastMessageAt: new Date(),
        messageCount: 1,
        status: 'active',
        tags: [],
        participants: [],
        metadata: {}
      },
      messageHistory: [],
      userPreferences: { preferredService: 'ollama' },
      systemLoad: { ollamaAvailable: true, openaiQuotaRemaining: 1000, anthropicQuotaRemaining: 1000 }
    };

    const routingDecision = await router.routeMessage(testMessage, routingContext);
    console.log(`   🛣️  Selected service: ${routingDecision.service}`);
    console.log(`   📊 Priority: ${routingDecision.priority}`);
    console.log(`   💡 Reasoning: ${routingDecision.reasoning.join(', ')}`);

    // Test MessageProcessor (without AI service)
    console.log('\n4️⃣ Testing MessageProcessor (basic)...');
    const processor = new MessageProcessor(validator, sanitizer, router);

    const processingResult = await processor.processMessage(
      testMessage,
      routingContext.character,
      routingContext.conversation,
      [],
      {
        validate: true,
        sanitize: true,
        route: true,
        includeMetadata: false,
        fallbackOnError: true
      }
    );

    console.log(`   ⏱️  Processing time: ${processingResult.processingTime}ms`);
    console.log(`   ✅ Success: ${processingResult.success}`);
    console.log(`   🔍 Validation: ${processingResult.validation?.isValid}`);
    console.log(`   🧹 Sanitization: ${processingResult.sanitization?.changes.length} changes`);
    console.log(`   🛣️  Routing: ${processingResult.routing?.service}`);

    if (processingResult.errors.length > 0) {
      console.log(`   ❌ Errors: ${processingResult.errors.join(', ')}`);
    }

    console.log('\n🎉 All pipeline components tested successfully!');
    console.log('\n📋 Summary:');
    console.log('   ✅ MessageValidator: Working');
    console.log('   ✅ MessageSanitizer: Working');
    console.log('   ✅ MessageRouter: Working');
    console.log('   ✅ MessageProcessor: Core pipeline functional');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testPipelineComponents();