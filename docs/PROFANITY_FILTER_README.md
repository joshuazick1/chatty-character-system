# Profanity Filter Toggle Feature

## Overview

The Chatty message processing pipeline now includes a configurable profanity filter that can be enabled or disabled through multiple methods. This feature provides flexibility for different use cases while maintaining content safety controls.

## Features

- ✅ **Multiple Configuration Methods**: Constructor, runtime toggle, environment variables, and processing options
- ✅ **Backward Compatibility**: Default behavior remains unchanged (profanity filter enabled)
- ✅ **Runtime Flexibility**: Can be toggled on/off without restarting the application
- ✅ **Environment Integration**: Supports configuration through environment variables
- ✅ **Type Safety**: Full TypeScript support with proper interfaces

## Usage Methods

### 1. Constructor Parameter

```typescript
// Enable profanity filter (default)
const validator = new MessageValidator(true);

// Disable profanity filter
const validator = new MessageValidator(false);
```

### 2. Runtime Toggle

```typescript
const validator = new MessageValidator();

// Check current status
console.log(validator.isProfanityFilterEnabled()); // true

// Disable profanity filter
validator.setProfanityFilterEnabled(false);

// Re-enable if needed
validator.setProfanityFilterEnabled(true);
```

### 3. Environment Variable

Set the environment variable before starting the application:

```bash
# Disable profanity filter
export DISABLE_PROFANITY_FILTER=true

# Enable profanity filter (default)
export DISABLE_PROFANITY_FILTER=false
# or simply don't set the variable
```

### 4. MessageProcessor Integration

```typescript
const processor = new MessageProcessor();

// Process with profanity filter disabled
const result = await processor.processMessage(
  message,
  character,
  conversation,
  messageHistory,
  {
    profanityFilterEnabled: false,
    // other options...
  }
);
```

## Configuration Options

The profanity filter can be configured through the application config:

```typescript
interface MessageProcessingConfig {
  profanityFilterEnabled: boolean;     // Enable/disable profanity filtering
  maxMessageLength: number;           // Maximum message length
  minMessageLength: number;           // Minimum message length
  spamDetectionEnabled: boolean;      // Enable/disable spam detection
  htmlSanitizationEnabled: boolean;   // Enable/disable HTML sanitization
}
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DISABLE_PROFANITY_FILTER` | `false` | Set to `true` to disable profanity filtering |
| `MAX_MESSAGE_LENGTH` | `2000` | Maximum allowed message length |
| `MIN_MESSAGE_LENGTH` | `1` | Minimum allowed message length |
| `DISABLE_SPAM_DETECTION` | `false` | Set to `true` to disable spam detection |
| `DISABLE_HTML_SANITIZATION` | `false` | Set to `true` to disable HTML sanitization |

## Examples

### Basic Usage

```javascript
const { MessageValidator } = require('./dist/services/MessageValidator');

async function processMessage(content) {
  // Create validator with profanity filter disabled
  const validator = new MessageValidator(false);

  const message = {
    id: 'msg-1',
    conversationId: 'conv-1',
    characterId: 'char-1',
    userId: 'user-1',
    content,
    sender: 'user',
    messageType: 'text',
    timestamp: new Date(),
    context: {},
    metadata: {}
  };

  const result = await validator.validateMessage(message);
  return result.isValid;
}
```

### Advanced Configuration

```javascript
const { MessageProcessor } = require('./dist/services/MessageProcessor');

// Create processor with custom configuration
const processor = new MessageProcessor(
  new MessageValidator(false), // Disable profanity filter
  undefined, // Use default sanitizer
  undefined, // Use default router
  undefined, // Use default AI service
  undefined  // Use default context builder
);

// Process messages
const result = await processor.processMessage(
  message,
  character,
  conversation,
  history,
  {
    profanityFilterEnabled: false,
    validate: true,
    sanitize: true,
    route: true
  }
);
```

## Testing

Run the included test to verify functionality:

```bash
# Test with profanity filter enabled (default)
npm run build && node test-profanity-toggle.js

# Test with profanity filter disabled
DISABLE_PROFANITY_FILTER=true npm run build && node test-profanity-toggle.js

# Run demo
npm run build && node demo-profanity-toggle.js
```

## Security Considerations

- **Default Behavior**: Profanity filter is enabled by default for safety
- **Content Monitoring**: When disabled, consider implementing alternative content moderation
- **Logging**: Consider logging when profanity filter is disabled for audit purposes
- **User Consent**: Inform users when profanity filtering is disabled

## API Reference

### MessageValidator

#### Constructor
```typescript
new MessageValidator(profanityFilterEnabled?: boolean)
```

#### Methods
```typescript
// Validate a message
validateMessage(message: ChatMessage, options?: ValidationOptions): Promise<ValidationResult>

// Enable/disable profanity filter
setProfanityFilterEnabled(enabled: boolean): void

// Check if profanity filter is enabled
isProfanityFilterEnabled(): boolean

// Configure from environment variables
configureFromEnvironment(): void
```

### MessageProcessor

#### Processing Options
```typescript
interface ProcessingOptions {
  profanityFilterEnabled?: boolean;
  validate?: boolean;
  sanitize?: boolean;
  route?: boolean;
  includeMetadata?: boolean;
  fallbackOnError?: boolean;
  maxRetries?: number;
}
```

## Troubleshooting

### Common Issues

1. **Filter not disabling**: Ensure the environment variable is set before application startup
2. **Runtime toggle not working**: Check that the validator instance is the same one being used
3. **Configuration not applying**: Verify that the config is being loaded correctly

### Debug Information

```javascript
const validator = new MessageValidator();
console.log('Profanity filter enabled:', validator.isProfanityFilterEnabled());
console.log('Environment DISABLE_PROFANITY_FILTER:', process.env.DISABLE_PROFANITY_FILTER);
```

## Future Enhancements

- Custom profanity word lists
- User-specific filter settings
- Advanced content moderation integration
- Machine learning-based content analysis
- Real-time filter updates