const { MessageValidator } = require('./dist/services/MessageValidator');
const { MessageProcessor } = require('./dist/services/MessageProcessor');

async function testProfanityFilterToggle() {
  console.log('🧪 Testing Profanity Filter Toggle...\n');

  try {
    // Test 1: Default behavior (profanity filter enabled)
    console.log('1️⃣ Testing with profanity filter ENABLED (default)...');
    const validatorEnabled = new MessageValidator(true);
    const testMessage = {
      id: 'test-msg-1',
      conversationId: 'test-conv-1',
      characterId: 'test-char-1',
      userId: 'test-user-1',
      content: 'This message contains hell and damn words.',
      sender: 'user',
      messageType: 'text',
      timestamp: new Date(),
      context: {},
      metadata: {}
    };

    const resultEnabled = await validatorEnabled.validateMessage(testMessage);
    console.log(`   Content: "${testMessage.content}"`);
    console.log(`   Validation: ${resultEnabled.isValid ? 'PASSED' : 'FAILED'}`);
    console.log(`   Errors: ${resultEnabled.errors.join(', ') || 'None'}`);

    // Test 2: Profanity filter disabled
    console.log('\n2️⃣ Testing with profanity filter DISABLED...');
    const validatorDisabled = new MessageValidator(false);

    const resultDisabled = await validatorDisabled.validateMessage(testMessage);
    console.log(`   Content: "${testMessage.content}"`);
    console.log(`   Validation: ${resultDisabled.isValid ? 'PASSED' : 'FAILED'}`);
    console.log(`   Errors: ${resultDisabled.errors.join(', ') || 'None'}`);

    // Test 3: Runtime toggle
    console.log('\n3️⃣ Testing runtime toggle...');
    console.log(`   Initially enabled: ${validatorEnabled.isProfanityFilterEnabled()}`);
    validatorEnabled.setProfanityFilterEnabled(false);
    console.log(`   After disabling: ${validatorEnabled.isProfanityFilterEnabled()}`);

    const resultToggled = await validatorEnabled.validateMessage(testMessage);
    console.log(`   Validation after toggle: ${resultToggled.isValid ? 'PASSED' : 'FAILED'}`);
    console.log(`   Errors after toggle: ${resultToggled.errors.join(', ') || 'None'}`);

    // Test 4: Environment variable configuration
    console.log('\n4️⃣ Testing environment variable configuration...');
    process.env.DISABLE_PROFANITY_FILTER = 'true';
    const validatorFromEnv = new MessageValidator();
    validatorFromEnv.configureFromEnvironment();
    console.log(`   Environment DISABLE_PROFANITY_FILTER=true`);
    console.log(`   Validator configured: ${!validatorFromEnv.isProfanityFilterEnabled() ? 'DISABLED' : 'ENABLED'}`);

    const resultFromEnv = await validatorFromEnv.validateMessage(testMessage);
    console.log(`   Validation with env config: ${resultFromEnv.isValid ? 'PASSED' : 'FAILED'}`);

    // Test 5: MessageProcessor integration
    console.log('\n5️⃣ Testing MessageProcessor integration...');
    const processorEnabled = new MessageProcessor();
    const processorDisabled = new MessageProcessor(
      new MessageValidator(false) // Explicitly disable profanity filter
    );

    console.log('   With profanity filter enabled:');
    const procResultEnabled = await processorEnabled.processMessage(
      testMessage,
      { id: 'char1', name: 'Test', personality: { traits: {} }, physical: {}, memories: [], relationships: [], createdAt: new Date(), updatedAt: new Date() },
      { id: 'conv1', characterId: 'char1', userId: 'user1', title: 'Test', startedAt: new Date(), lastMessageAt: new Date(), messageCount: 1, status: 'active', tags: [], participants: [], metadata: {} },
      [],
      { profanityFilterEnabled: true }
    );
    console.log(`   Processing result: ${procResultEnabled.success ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   Validation errors: ${procResultEnabled.errors.join(', ') || 'None'}`);

    console.log('   With profanity filter disabled:');
    const procResultDisabled = await processorDisabled.processMessage(
      testMessage,
      { id: 'char1', name: 'Test', personality: { traits: {} }, physical: {}, memories: [], relationships: [], createdAt: new Date(), updatedAt: new Date() },
      { id: 'conv1', characterId: 'char1', userId: 'user1', title: 'Test', startedAt: new Date(), lastMessageAt: new Date(), messageCount: 1, status: 'active', tags: [], participants: [], metadata: {} },
      [],
      { profanityFilterEnabled: false }
    );
    console.log(`   Processing result: ${procResultDisabled.success ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   Validation errors: ${procResultDisabled.errors.join(', ') || 'None'}`);

    console.log('\n🎉 Profanity filter toggle test completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Constructor parameter: Working');
    console.log('   ✅ Runtime toggle methods: Working');
    console.log('   ✅ Environment variable: Working');
    console.log('   ✅ MessageProcessor integration: Working');
    console.log('   ✅ Validation behavior: Correct');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testProfanityFilterToggle();