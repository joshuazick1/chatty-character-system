import { AppConfig } from '../types';

/**
 * Application configuration
 * Loads from environment variables with defaults
 */
export function getConfig(): AppConfig {
  return {
    port: parseInt(process.env.PORT || '3001', 10),
    environment: (process.env.NODE_ENV as 'development' | 'production' | 'test') || 'development',

    database: {
      type: (process.env.DATABASE_TYPE as 'memory' | 'file' | 'supabase') || 'memory',
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseKey: process.env.SUPABASE_ANON_KEY,
      filePath: process.env.DATABASE_FILE_PATH || './data/chatty.db'
    },

    auth: {
      jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
      jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
      bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10)
    },

    ai: {
      provider: (process.env.AI_PROVIDER as 'openai' | 'anthropic' | 'local') || 'local',
      apiKey: process.env.AI_API_KEY || 'dummy-key',
      model: process.env.AI_MODEL || 'gpt-4',
      maxTokens: parseInt(process.env.AI_MAX_TOKENS || '2000', 10),
      temperature: parseFloat(process.env.AI_TEMPERATURE || '0.7')
    },

    messageProcessing: {
      profanityFilterEnabled: process.env.DISABLE_PROFANITY_FILTER !== 'true',
      maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '2000', 10),
      minMessageLength: parseInt(process.env.MIN_MESSAGE_LENGTH || '1', 10),
      spamDetectionEnabled: process.env.DISABLE_SPAM_DETECTION !== 'true',
      htmlSanitizationEnabled: process.env.DISABLE_HTML_SANITIZATION !== 'true'
    }
  };
}

// For backward compatibility
export const config = getConfig();

/**
 * Validate configuration
 * Throws error if required configuration is missing
 */
export function validateConfig(): void {
  const errors: string[] = [];

  // Database validation
  if ((process.env.DATABASE_TYPE as 'memory' | 'file' | 'supabase') === 'supabase') {
    if (!process.env.SUPABASE_URL || process.env.SUPABASE_URL.trim() === '') {
      errors.push('SUPABASE_URL is required when using Supabase');
    }
    if (!process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY.trim() === '') {
      errors.push('SUPABASE_ANON_KEY is required when using Supabase');
    }
  }

  // AI validation
  const aiProvider = (process.env.AI_PROVIDER as 'openai' | 'anthropic' | 'local' | 'mock') || 'local';
  if (aiProvider !== 'local' && aiProvider !== 'mock' && (!process.env.AI_API_KEY || process.env.AI_API_KEY.trim() === '')) {
    errors.push(`${aiProvider.toUpperCase()}_API_KEY is required when using ${aiProvider}`);
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

/**
 * Print configuration summary (without sensitive data)
 */
export function printConfigSummary(): void {
  const currentConfig = getConfig();
  console.log('🔧 Configuration Summary:');
  console.log(`   Environment: ${currentConfig.environment}`);
  console.log(`   Port: ${currentConfig.port}`);
  console.log(`   Database: ${currentConfig.database.type}`);
  console.log(`   AI Provider: ${currentConfig.ai.provider} (${currentConfig.ai.model})`);
  console.log(`   Profanity Filter: ${currentConfig.messageProcessing.profanityFilterEnabled ? '✅ Enabled' : '❌ Disabled'}`);
  console.log(`   Message Length: ${currentConfig.messageProcessing.minMessageLength}-${currentConfig.messageProcessing.maxMessageLength} chars`);

  if (currentConfig.database.type === 'supabase') {
    console.log(`   Supabase URL: ${currentConfig.database.supabaseUrl ? '✅ Set' : '❌ Missing'}`);
    console.log(`   Supabase Key: ${currentConfig.database.supabaseKey ? '✅ Set' : '❌ Missing'}`);
  }

  if (currentConfig.ai.provider !== 'local') {
    console.log(`   AI API Key: ${currentConfig.ai.apiKey ? '✅ Set' : '❌ Missing'}`);
  }
}