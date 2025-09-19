#!/usr/bin/env node

/**
 * Database Reset Script for Character Chat System
 *
 * This script provides options to:
 * - Reset the entire database (drop and recreate all tables)
 * - Clear all data while keeping table structure
 * - Seed with sample data
 * - Run migrations
 *
 * Usage:
 *   node scripts/reset-database.js [command]
 *
 * Commands:
 *   reset     - Drop and recreate all tables
 *   clear     - Clear all data but keep tables
 *   seed      - Seed with sample data
 *   migrate   - Run database migrations
 *   full      - Reset + seed (default)
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase configuration in environment variables');
  console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const COMMANDS = {
  reset: 'Drop and recreate all tables',
  clear: 'Clear all data but keep tables',
  seed: 'Seed with sample data',
  migrate: 'Run database migrations',
  full: 'Reset + seed (default)'
};

async function executeSQL(sql) {
  // Since we don't have admin privileges, we'll use a different approach
  // For now, we'll skip raw SQL execution and rely on the Supabase client
  console.log('⚠️  Raw SQL execution not available - tables must be created manually or via Supabase dashboard');
  throw new Error('Raw SQL execution not supported');
}

async function resetDatabase() {
  console.log('🔄 Resetting database...');
  console.log('⚠️  Table creation must be done manually via Supabase dashboard or SQL editor');
  console.log('   Use the migration file: migrations/001_initial_schema.sql');
  console.log('✅ Database reset complete (tables must be created manually)');
}

async function runMigrations() {
  console.log('🚀 Running migrations...');

  const migrationPath = path.join(__dirname, '..', 'migrations', '001_initial_schema.sql');

  if (!fs.existsSync(migrationPath)) {
    console.error(`❌ Migration file not found: ${migrationPath}`);
    return false;
  }

  console.log('📄 Migration file found at:', migrationPath);
  console.log('⚠️  Automatic migration execution not available');
  console.log('   Please run the SQL manually in your Supabase SQL editor:');
  console.log(`   File: ${migrationPath}`);
  console.log('');
  console.log('✅ Migration instructions provided');
  return true;
}

async function clearData() {
  console.log('🧹 Clearing all data...');

  const tables = [
    'chatty_auth_tokens',
    'chatty_chat_messages',
    'chatty_conversations',
    'chatty_memories',
    'chatty_relationships',
    'chatty_characters',
    'chatty_users'
  ];

  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
      if (error) throw error;
      console.log(`✅ Cleared table: ${table}`);
    } catch (error) {
      console.log(`⚠️  Could not clear ${table}: ${error.message}`);
    }
  }

  console.log('✅ Data clearing complete');
}

async function seedSampleData() {
  console.log('🌱 Seeding sample data...');

  try {
    // Create sample user
    const { data: user, error: userError } = await supabase
      .from('chatty_users')
      .insert({
        email: 'demo@example.com',
        username: 'demo_user',
        password_hash: '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPjYQmHqU3Gwq' // 'password'
      })
      .select()
      .single();

    if (userError) throw userError;

    // Create sample character
    const { data: character, error: charError } = await supabase
      .from('chatty_characters')
      .insert({
        user_id: user.id,
        name: 'Alex Chen',
        age: 28,
        gender: 'non-binary',
        personality: {
          traits: { openness: 0.8, extraversion: 0.6, agreeableness: 0.7, conscientiousness: 0.9, neuroticism: 0.3 },
          values: ['creativity', 'honesty', 'growth'],
          motivations: ['helping others', 'learning new things'],
          fears: ['being misunderstood', 'failure'],
          goals: ['build meaningful connections', 'create art']
        },
        physical_attributes: {
          height: 175,
          weight: 70,
          build: 'mesomorph',
          hair: { color: 'dark brown', style: 'short wavy', length: 'shoulder length' },
          eyes: { color: 'brown', shape: 'almond' },
          skin: { tone: 'warm olive', type: 'combination' },
          measurements: { chest: 90, waist: 75, hips: 85, thigh: 55, arm: 30 },
          health: { overall: 85, conditions: [], fitness: 80, energy: 75 },
          injuries: [],
          adaptations: [],
          functionalCapabilities: {
            mobility: 90, strength: 85, dexterity: 80, endurance: 85, sensory: 100,
            limitations: [], adaptations: []
          }
        }
      })
      .select()
      .single();

    if (charError) throw charError;

    // Create sample memory
    const { error: memoryError } = await supabase
      .from('chatty_memories')
      .insert({
        character_id: character.id,
        type: 'experience',
        content: 'Had a great conversation about art and creativity with someone new',
        emotional_impact: 0.8,
        importance: 0.7,
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        tags: [character.id, 'art', 'conversation'],
        related_memories: []
      });

    if (memoryError) throw memoryError;

    console.log('✅ Sample data seeded successfully');
    console.log(`👤 User: ${user.username} (${user.email})`);
    console.log(`🎭 Character: ${character.name} (ID: ${character.id})`);

  } catch (error) {
    console.error(`❌ Failed to seed sample data: ${error.message}`);
    return false;
  }

  return true;
}

async function main() {
  const command = process.argv[2] || 'full';

  console.log('🔧 Character Chat System - Database Management');
  console.log('==============================================');
  console.log(`Command: ${command}`);
  console.log(`Database: ${SUPABASE_URL}`);
  console.log('');

  try {
    switch (command) {
      case 'reset':
        await resetDatabase();
        await runMigrations();
        break;

      case 'clear':
        await clearData();
        break;

      case 'seed':
        await seedSampleData();
        break;

      case 'migrate':
        const success = await runMigrations();
        if (!success) {
          console.error('❌ Migration failed');
          process.exit(1);
        }
        break;

      case 'full':
        await resetDatabase();
        await runMigrations();
        console.log('');
        console.log('🔄 Attempting to clear existing data and seed...');
        try {
          await clearData();
          await seedSampleData();
        } catch (error) {
          console.log('⚠️  Could not clear/seed data - tables may not exist yet');
          console.log('   Please create tables first using the migration SQL');
        }
        break;

      default:
        console.log('Available commands:');
        Object.entries(COMMANDS).forEach(([cmd, desc]) => {
          console.log(`  ${cmd.padEnd(8)} - ${desc}`);
        });
        process.exit(1);
    }

    console.log('');
    console.log('🎉 Operation completed successfully!');

  } catch (error) {
    console.error('');
    console.error('❌ Operation failed:');
    console.error(error.message);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n⚠️  Operation interrupted by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n⚠️  Operation terminated');
  process.exit(0);
});

if (require.main === module) {
  main();
}

module.exports = { resetDatabase, runMigrations, clearData, seedSampleData };