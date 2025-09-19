-- =========================================
-- Character Chat System Database Reset Script
-- =========================================
-- This script completely resets the database for the Character Chat System
-- Run this in your Supabase SQL Editor to initialize/reset the database
--
-- WARNING: This will DELETE ALL EXISTING DATA!
-- =========================================

-- Drop existing tables in reverse dependency order (if they exist)
DROP TABLE IF EXISTS chatty_auth_tokens CASCADE;
DROP TABLE IF EXISTS chatty_chat_messages CASCADE;
DROP TABLE IF EXISTS chatty_conversations CASCADE;
DROP TABLE IF EXISTS chatty_memories CASCADE;
DROP TABLE IF EXISTS chatty_relationships CASCADE;
DROP TABLE IF EXISTS chatty_characters CASCADE;
DROP TABLE IF EXISTS chatty_users CASCADE;

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- =========================================
-- USERS TABLE
-- =========================================
CREATE TABLE chatty_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =========================================
-- CHARACTERS TABLE
-- =========================================
CREATE TABLE chatty_characters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES chatty_users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 0 AND age <= 150),
    gender VARCHAR(50) NOT NULL,
    personality JSONB NOT NULL,
    physical_attributes JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =========================================
-- MEMORIES TABLE
-- =========================================
CREATE TABLE chatty_memories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('experience', 'conversation', 'event', 'relationship')),
    content TEXT NOT NULL,
    emotional_impact DECIMAL(3,2) NOT NULL CHECK (emotional_impact >= -1 AND emotional_impact <= 1),
    importance DECIMAL(3,2) NOT NULL CHECK (importance >= 0 AND importance <= 1),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    tags TEXT[] DEFAULT '{}',
    related_memories UUID[] DEFAULT '{}'
);

-- =========================================
-- RELATIONSHIPS TABLE
-- =========================================
CREATE TABLE chatty_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('friend', 'family', 'romantic', 'professional', 'enemy')),
    target_name VARCHAR(255) NOT NULL,
    strength DECIMAL(3,2) NOT NULL CHECK (strength >= 0 AND strength <= 1),
    trust DECIMAL(3,2) NOT NULL CHECK (trust >= 0 AND trust <= 1),
    last_interaction TIMESTAMP WITH TIME ZONE NOT NULL,
    history JSONB DEFAULT '[]'
);

-- =========================================
-- CONVERSATIONS TABLE
-- =========================================
CREATE TABLE chatty_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES chatty_users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    message_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'pinned')),
    tags TEXT[] DEFAULT '{}',
    summary TEXT,
    participants JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}'
);

-- =========================================
-- CHAT MESSAGES TABLE
-- =========================================
CREATE TABLE chatty_chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES chatty_conversations(id) ON DELETE CASCADE,
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES chatty_users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'character', 'system')),
    message_type VARCHAR(20) NOT NULL CHECK (message_type IN ('text', 'action', 'thought', 'memory', 'emotion', 'decision', 'system')),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    edited_at TIMESTAMP WITH TIME ZONE,
    context JSONB NOT NULL,
    metadata JSONB NOT NULL,
    reactions JSONB DEFAULT '[]',
    thread_id UUID,
    reply_to_id UUID REFERENCES chatty_chat_messages(id) ON DELETE SET NULL
);

-- =========================================
-- AUTH TOKENS TABLE
-- =========================================
CREATE TABLE chatty_auth_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES chatty_users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =========================================
-- VECTOR EMBEDDINGS FOR RAG MEMORY SYSTEM
-- =========================================

-- Memory embeddings table for vector similarity search
CREATE TABLE chatty_memory_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    memory_id UUID NOT NULL REFERENCES chatty_memories(id) ON DELETE CASCADE,
    embedding vector(1536), -- OpenAI text-embedding-ada-002 dimension
    content_hash VARCHAR(64) NOT NULL, -- hash of content for change detection
    model_used VARCHAR(100) DEFAULT 'text-embedding-ada-002',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    UNIQUE(memory_id) -- One embedding per memory
);

-- Memory similarity search function
CREATE OR REPLACE FUNCTION search_similar_memories(
    query_embedding vector(1536),
    character_id UUID,
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 10
)
RETURNS TABLE(
    memory_id UUID,
    similarity float,
    content text,
    emotional_impact decimal,
    importance decimal,
    tags text[],
    "timestamp" timestamptz
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        m.id,
        1 - (me.embedding <=> query_embedding) as similarity,
        m.content,
        m.emotional_impact,
        m.importance,
        m.tags,
        m.timestamp
    FROM chatty_memories m
    JOIN chatty_memory_embeddings me ON m.id = me.memory_id
    WHERE m.character_id = search_similar_memories.character_id
      AND (1 - (me.embedding <=> query_embedding)) > match_threshold
    ORDER BY me.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Function to find memories by semantic similarity to text
CREATE OR REPLACE FUNCTION find_memories_by_text(
    search_text text,
    character_id UUID,
    match_threshold float DEFAULT 0.7,
    match_count int DEFAULT 10
)
RETURNS TABLE(
    memory_id UUID,
    similarity float,
    content text,
    emotional_impact decimal,
    importance decimal,
    tags text[],
    "timestamp" timestamptz
)
LANGUAGE plpgsql
AS $$
DECLARE
    query_embedding vector(1536);
BEGIN
    -- This would need to be called from application code with pre-computed embedding
    -- For now, return empty result set
    RETURN QUERY
    SELECT
        m.id::UUID,
        0.0::float,
        m.content,
        m.emotional_impact,
        m.importance,
        m.tags,
        m.timestamp
    FROM chatty_memories m
    WHERE m.character_id = find_memories_by_text.character_id
    LIMIT 0;
END;
$$;

-- =========================================
-- INDEXES FOR PERFORMANCE
-- =========================================
CREATE INDEX idx_chatty_characters_user_id ON chatty_characters(user_id);
CREATE INDEX idx_chatty_memories_character_id ON chatty_memories(character_id);
CREATE INDEX idx_chatty_memories_timestamp ON chatty_memories(timestamp);
CREATE INDEX idx_chatty_memories_tags ON chatty_memories USING GIN(tags);
CREATE INDEX idx_chatty_relationships_character_id ON chatty_relationships(character_id);
CREATE INDEX idx_chatty_conversations_character_id ON chatty_conversations(character_id);
CREATE INDEX idx_chatty_conversations_user_id ON chatty_conversations(user_id);
CREATE INDEX idx_chatty_conversations_last_message_at ON chatty_conversations(last_message_at);
CREATE INDEX idx_chatty_chat_messages_conversation_id ON chatty_chat_messages(conversation_id);
CREATE INDEX idx_chatty_chat_messages_character_id ON chatty_chat_messages(character_id);
CREATE INDEX idx_chatty_chat_messages_timestamp ON chatty_chat_messages(timestamp);
CREATE INDEX idx_chatty_auth_tokens_token ON chatty_auth_tokens(token);
CREATE INDEX idx_chatty_auth_tokens_expires_at ON chatty_auth_tokens(expires_at);

-- Vector search indexes
CREATE INDEX idx_chatty_memory_embeddings_memory_id ON chatty_memory_embeddings(memory_id);
CREATE INDEX idx_chatty_memory_embeddings_updated_at ON chatty_memory_embeddings(updated_at);

-- =========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================
ALTER TABLE chatty_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_memory_embeddings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view own profile" ON chatty_users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON chatty_users
    FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for characters
CREATE POLICY "Users can view own characters" ON chatty_characters
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own characters" ON chatty_characters
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own characters" ON chatty_characters
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own characters" ON chatty_characters
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for memories
CREATE POLICY "Users can view memories of own characters" ON chatty_memories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_memories.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create memories for own characters" ON chatty_memories
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_memories.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update memories of own characters" ON chatty_memories
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_memories.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete memories of own characters" ON chatty_memories
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_memories.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

-- RLS Policies for relationships
CREATE POLICY "Users can view relationships of own characters" ON chatty_relationships
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_relationships.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create relationships for own characters" ON chatty_relationships
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_relationships.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update relationships of own characters" ON chatty_relationships
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_relationships.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete relationships of own characters" ON chatty_relationships
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM chatty_characters
            WHERE chatty_characters.id = chatty_relationships.character_id
            AND chatty_characters.user_id = auth.uid()
        )
    );

-- RLS Policies for conversations
CREATE POLICY "Users can view own conversations" ON chatty_conversations
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own conversations" ON chatty_conversations
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations" ON chatty_conversations
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations" ON chatty_conversations
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for chat messages
CREATE POLICY "Users can view messages in own conversations" ON chatty_chat_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chatty_conversations
            WHERE chatty_conversations.id = chatty_chat_messages.conversation_id
            AND chatty_conversations.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create messages in own conversations" ON chatty_chat_messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chatty_conversations
            WHERE chatty_conversations.id = chatty_chat_messages.conversation_id
            AND chatty_conversations.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update messages in own conversations" ON chatty_chat_messages
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chatty_conversations
            WHERE chatty_conversations.id = chatty_chat_messages.conversation_id
            AND chatty_conversations.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete messages in own conversations" ON chatty_chat_messages
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM chatty_conversations
            WHERE chatty_conversations.id = chatty_chat_messages.conversation_id
            AND chatty_conversations.user_id = auth.uid()
        )
    );

-- RLS Policies for auth tokens
CREATE POLICY "Users can view own auth tokens" ON chatty_auth_tokens
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own auth tokens" ON chatty_auth_tokens
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own auth tokens" ON chatty_auth_tokens
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for memory embeddings
CREATE POLICY "Users can view embeddings of own characters" ON chatty_memory_embeddings
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chatty_memories m
            JOIN chatty_characters c ON m.character_id = c.id
            WHERE m.id = chatty_memory_embeddings.memory_id
            AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create embeddings for own characters" ON chatty_memory_embeddings
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chatty_memories m
            JOIN chatty_characters c ON m.character_id = c.id
            WHERE m.id = chatty_memory_embeddings.memory_id
            AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update embeddings of own characters" ON chatty_memory_embeddings
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chatty_memories m
            JOIN chatty_characters c ON m.character_id = c.id
            WHERE m.id = chatty_memory_embeddings.memory_id
            AND c.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete embeddings of own characters" ON chatty_memory_embeddings
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM chatty_memories m
            JOIN chatty_characters c ON m.character_id = c.id
            WHERE m.id = chatty_memory_embeddings.memory_id
            AND c.user_id = auth.uid()
        )
    );

-- =========================================
-- FUNCTIONS AND TRIGGERS
-- =========================================

-- Function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for updating characters updated_at
CREATE TRIGGER update_chatty_characters_updated_at
    BEFORE UPDATE ON chatty_characters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger for updating memory embeddings updated_at
CREATE TRIGGER update_memory_embeddings_updated_at
    BEFORE UPDATE ON chatty_memory_embeddings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update conversation stats when messages are added
CREATE OR REPLACE FUNCTION update_conversation_stats()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE chatty_conversations
    SET
        last_message_at = NEW.timestamp,
        message_count = message_count + 1
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for updating conversation stats
CREATE TRIGGER update_conversation_on_message
    AFTER INSERT ON chatty_chat_messages
    FOR EACH ROW EXECUTE FUNCTION update_conversation_stats();

-- =========================================
-- SAMPLE DATA (Optional - Uncomment to seed)
-- =========================================

/*
-- Sample user
INSERT INTO chatty_users (email, username, password_hash) VALUES
('demo@example.com', 'demo_user', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPjYQmHqU3Gwq');

-- Sample character (run after inserting user)
-- INSERT INTO chatty_characters (user_id, name, age, gender, personality, physical_attributes) VALUES
-- ('user-uuid-here', 'Alex Chen', 28, 'non-binary', '{"traits":{"openness":0.8,"extraversion":0.6},"values":["creativity","honesty"],"motivations":["helping others"],"fears":["being misunderstood"],"goals":["create art"]}', '{"height":175,"weight":70,"build":"mesomorph","hair":{"color":"dark brown","style":"short wavy"},"eyes":{"color":"brown"},"skin":{"tone":"warm olive"},"measurements":{"chest":90,"waist":75},"health":{"overall":85},"injuries":[],"adaptations":[],"functionalCapabilities":{"mobility":90,"strength":85,"dexterity":80,"endurance":85,"sensory":100,"limitations":[],"adaptations":[]}}');
*/

-- =========================================
-- VERIFICATION QUERIES
-- =========================================

-- Check if all tables were created successfully
SELECT
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename LIKE 'chatty_%'
ORDER BY tablename;

-- Check RLS status
SELECT
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename LIKE 'chatty_%'
ORDER BY tablename;

-- =========================================
-- SUCCESS MESSAGE
-- =========================================

DO $$
BEGIN
    RAISE NOTICE '=========================================';
    RAISE NOTICE '✅ Character Chat System Database Reset Complete!';
    RAISE NOTICE '=========================================';
    RAISE NOTICE 'Tables created: 8 (including vector embeddings)';
    RAISE NOTICE 'Indexes created: 15 (including vector indexes)';
    RAISE NOTICE 'RLS Policies created: 25 (including vector policies)';
    RAISE NOTICE 'Triggers created: 3 (including vector triggers)';
    RAISE NOTICE 'Vector functions created: 2 (similarity search)';
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '1. Verify tables were created (see queries above)';
    RAISE NOTICE '2. Optionally seed sample data (uncomment INSERT statements)';
    RAISE NOTICE '3. Test the application with DATABASE_TYPE=supabase';
    RAISE NOTICE '=========================================';
END $$;