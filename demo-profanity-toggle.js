#!/usr/bin/env node

/**
 * Demo: Profanity Filter Toggle
 *
 * This script demonstrates how to enable/disable the profanity filter
 * in the Chatty message processing pipeline.
 */

const { MessageValidator } = require('./dist/services/MessageValidator');
const { MessageProcessor } = require('./dist/services/MessageProcessor');

async function demoProfanityToggle() {
  console.log('🎭 Chatty - Profanity Filter Toggle Demo\n');

  const testMessage = {
    id: 'demo-msg-1',
    conversationId: 'demo-conv-1',
    characterId: 'demo-char-1',
    userId: 'demo-user-1',
    content: 'This message contains some potentially offensive words like hell and damn.',
    sender: 'user',
    messageType: 'text',
    timestamp: new Date(),
    context: {},
    metadata: {}
  };

  console.log('📝 Test Message:', `"${testMessage.content}"\n`);

  // Method 1: Constructor parameter
  console.log('1️⃣ Method 1: Constructor Parameter');
  console.log('   ✅ Enabled:');
  const validatorEnabled = new MessageValidator(true);
  const resultEnabled = await validatorEnabled.validateMessage(testMessage);
  console.log(`      Result: ${resultEnabled.isValid ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`      Errors: ${resultEnabled.errors.join(', ') || 'None'}`);

  console.log('   ❌ Disabled:');
  const validatorDisabled = new MessageValidator(false);
  const resultDisabled = await validatorDisabled.validateMessage(testMessage);
  console.log(`      Result: ${resultDisabled.isValid ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`      Errors: ${resultDisabled.errors.join(', ') || 'None'}\n`);

  // Method 2: Runtime toggle
  console.log('2️⃣ Method 2: Runtime Toggle');
  console.log('   Before toggle:', validatorEnabled.isProfanityFilterEnabled() ? '✅ Enabled' : '❌ Disabled');
  validatorEnabled.setProfanityFilterEnabled(false);
  console.log('   After toggle:', validatorEnabled.isProfanityFilterEnabled() ? '✅ Enabled' : '❌ Disabled');

  const resultToggled = await validatorEnabled.validateMessage(testMessage);
  console.log(`   Validation result: ${resultToggled.isValid ? '✅ PASSED' : '❌ FAILED'}\n`);

  // Method 3: Environment variable
  console.log('3️⃣ Method 3: Environment Variable');
  console.log('   Set DISABLE_PROFANITY_FILTER=true');
  process.env.DISABLE_PROFANITY_FILTER = 'true';

  const validatorFromEnv = new MessageValidator();
  validatorFromEnv.configureFromEnvironment();
  console.log('   Configured from environment:', !validatorFromEnv.isProfanityFilterEnabled() ? '❌ Disabled' : '✅ Enabled');

  const resultFromEnv = await validatorFromEnv.validateMessage(testMessage);
  console.log(`   Validation result: ${resultFromEnv.isValid ? '✅ PASSED' : '❌ FAILED'}\n`);

  // Method 4: MessageProcessor integration
  console.log('4️⃣ Method 4: MessageProcessor Integration');

  const processorEnabled = new MessageProcessor(
    new MessageValidator(true)
  );

  const processorDisabled = new MessageProcessor(
    new MessageValidator(false)
  );

  const mockCharacter = {
    id: 'demo-char-1',
    name: 'Demo Character',
    personality: { traits: {} },
    physical: {},
    memories: [],
    relationships: [],
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockConversation = {
    id: 'demo-conv-1',
    characterId: 'demo-char-1',
    userId: 'demo-user-1',
    title: 'Demo Conversation',
    startedAt: new Date(),
    lastMessageAt: new Date(),
    messageCount: 1,
    status: 'active',
    tags: [],
    participants: [],
    metadata: {}
  };

  console.log('   With profanity filter enabled:');
  try {
    const procResultEnabled = await processorEnabled.processMessage(
      testMessage,
      mockCharacter,
      mockConversation,
      [],
      { profanityFilterEnabled: true }
    );
    console.log(`      Result: ${procResultEnabled.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`      Errors: ${procResultEnabled.errors.join(', ') || 'None'}`);
  } catch (error) {
    console.log(`      Result: ❌ FAILED (${error.message})`);
  }

  console.log('   With profanity filter disabled:');
  try {
    const procResultDisabled = await processorDisabled.processMessage(
      testMessage,
      mockCharacter,
      mockConversation,
      [],
      { profanityFilterEnabled: false }
    );
    console.log(`      Result: ${procResultDisabled.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`      Errors: ${procResultDisabled.errors.join(', ') || 'None'}`);
  } catch (error) {
    console.log(`      Result: ❌ FAILED (${error.message})`);
  }

  console.log('\n🎉 Demo completed!');
  console.log('\n💡 Usage Summary:');
  console.log('   • Constructor: new MessageValidator(false)');
  console.log('   • Runtime: validator.setProfanityFilterEnabled(false)');
  console.log('   • Environment: DISABLE_PROFANITY_FILTER=true');
  console.log('   • Processor: { profanityFilterEnabled: false }');
  console.log('\n📚 For more details, see the MessageValidator class documentation.');
}

// Run the demo
if (require.main === module) {
  demoProfanityToggle().catch(console.error);
}

module.exports = { demoProfanityToggle };