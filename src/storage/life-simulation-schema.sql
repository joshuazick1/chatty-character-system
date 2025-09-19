-- Life Simulation Database Schema Extensions
-- This file contains the SQL schema for life simulation features

-- =====================================================
-- LIFE EVENTS TABLE
-- =====================================================
-- Stores all life events that affect character development
CREATE TABLE IF NOT EXISTS chatty_life_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'health_change', 'relationship_update', 'personality_evolution',
        'physical_change', 'emotional_event', 'milestone', 'personality_insight'
    )),
    description TEXT NOT NULL,
    impact JSONB, -- Flexible structure for different impact types
    importance DECIMAL(3,2) NOT NULL DEFAULT 0.5 CHECK (importance >= 0 AND importance <= 1),
    related_memories UUID[] DEFAULT '{}', -- Array of memory IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for life events
CREATE INDEX IF NOT EXISTS idx_life_events_character_id ON chatty_life_events(character_id);
CREATE INDEX IF NOT EXISTS idx_life_events_type ON chatty_life_events(type);
CREATE INDEX IF NOT EXISTS idx_life_events_created_at ON chatty_life_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_life_events_importance ON chatty_life_events(importance DESC);

-- =====================================================
-- SIMULATION STATE TABLE
-- =====================================================
-- Tracks the current state of life simulation for each character
CREATE TABLE IF NOT EXISTS chatty_simulation_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE UNIQUE,
    last_simulation TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    simulation_age_days INTEGER NOT NULL DEFAULT 0, -- Days since last real interaction
    pending_events_count INTEGER NOT NULL DEFAULT 0,
    next_simulation_due TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    health_snapshot JSONB, -- Current health state snapshot
    relationship_summary JSONB, -- Summary of relationship states
    personality_baseline JSONB, -- Original personality traits
    physical_baseline JSONB, -- Original physical attributes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for simulation state
CREATE INDEX IF NOT EXISTS idx_simulation_state_character_id ON chatty_simulation_state(character_id);
CREATE INDEX IF NOT EXISTS idx_simulation_state_next_due ON chatty_simulation_state(next_simulation_due);
CREATE INDEX IF NOT EXISTS idx_simulation_state_last_simulation ON chatty_simulation_state(last_simulation DESC);

-- =====================================================
-- AUTONOMOUS ACTIONS TABLE
-- =====================================================
-- Stores autonomous actions/decisions made by characters
CREATE TABLE IF NOT EXISTS chatty_autonomous_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES chatty_users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'message', 'notification', 'memory_recall', 'relationship_initiative',
        'reminder', 'suggestion', 'emotional_expression'
    )),
    content TEXT NOT NULL,
    priority DECIMAL(3,2) NOT NULL DEFAULT 0.5 CHECK (priority >= 0 AND priority <= 1),
    context JSONB, -- Additional context for the action
    trigger_event_id UUID REFERENCES chatty_life_events(id), -- What triggered this action
    executed BOOLEAN NOT NULL DEFAULT FALSE,
    executed_at TIMESTAMP WITH TIME ZONE,
    result JSONB, -- Result of execution (success/failure details)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for autonomous actions
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_character_id ON chatty_autonomous_actions(character_id);
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_user_id ON chatty_autonomous_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_type ON chatty_autonomous_actions(type);
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_executed ON chatty_autonomous_actions(executed);
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_created_at ON chatty_autonomous_actions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_autonomous_actions_priority ON chatty_autonomous_actions(priority DESC);

-- =====================================================
-- SIMULATION HISTORY TABLE
-- =====================================================
-- Historical record of simulation runs for analytics and debugging
CREATE TABLE IF NOT EXISTS chatty_simulation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    simulation_type VARCHAR(20) NOT NULL CHECK (simulation_type IN ('daily', 'weekly', 'monthly')),
    duration_days INTEGER NOT NULL,
    events_count INTEGER NOT NULL DEFAULT 0,
    changes_summary JSONB, -- Summary of all changes made
    performance_metrics JSONB, -- Timing and performance data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for simulation history
CREATE INDEX IF NOT EXISTS idx_simulation_history_character_id ON chatty_simulation_history(character_id);
CREATE INDEX IF NOT EXISTS idx_simulation_history_type ON chatty_simulation_history(simulation_type);
CREATE INDEX IF NOT EXISTS idx_simulation_history_created_at ON chatty_simulation_history(created_at DESC);

-- =====================================================
-- EVOLUTION HISTORY TABLE
-- =====================================================
-- Tracks personality and physical evolution over time
CREATE TABLE IF NOT EXISTS chatty_evolution_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    character_id UUID NOT NULL REFERENCES chatty_characters(id) ON DELETE CASCADE,
    evolution_type VARCHAR(30) NOT NULL CHECK (evolution_type IN (
        'personality', 'physical', 'health', 'relationship', 'age'
    )),
    changes JSONB NOT NULL, -- What changed and by how much
    significance DECIMAL(3,2) NOT NULL DEFAULT 0.5 CHECK (significance >= 0 AND significance <= 1),
    trigger_events UUID[] DEFAULT '{}', -- Life events that triggered this evolution
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for evolution history
CREATE INDEX IF NOT EXISTS idx_evolution_history_character_id ON chatty_evolution_history(character_id);
CREATE INDEX IF NOT EXISTS idx_evolution_history_type ON chatty_evolution_history(evolution_type);
CREATE INDEX IF NOT EXISTS idx_evolution_history_significance ON chatty_evolution_history(significance DESC);
CREATE INDEX IF NOT EXISTS idx_evolution_history_created_at ON chatty_evolution_history(created_at DESC);

-- =====================================================
-- MEMORY AGING EXTENSIONS
-- =====================================================
-- Add aging-related columns to existing memories table

-- Add aging columns to chatty_memories table
ALTER TABLE chatty_memories
ADD COLUMN IF NOT EXISTS last_accessed TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS access_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS decay_rate DECIMAL(5,4) DEFAULT 0.001,
ADD COLUMN IF NOT EXISTS consolidation_level DECIMAL(3,2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS original_importance DECIMAL(3,2);

-- Create indexes for memory aging
CREATE INDEX IF NOT EXISTS idx_memories_last_accessed ON chatty_memories(last_accessed);
CREATE INDEX IF NOT EXISTS idx_memories_access_count ON chatty_memories(access_count);
CREATE INDEX IF NOT EXISTS idx_memories_decay_rate ON chatty_memories(decay_rate);
CREATE INDEX IF NOT EXISTS idx_memories_consolidation_level ON chatty_memories(consolidation_level);
CREATE INDEX IF NOT EXISTS idx_memories_importance_decay ON chatty_memories(importance, last_accessed);

-- =====================================================
-- TRIGGERS FOR UPDATED_AT
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at columns
CREATE TRIGGER update_life_events_updated_at
    BEFORE UPDATE ON chatty_life_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_simulation_state_updated_at
    BEFORE UPDATE ON chatty_simulation_state
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_autonomous_actions_updated_at
    BEFORE UPDATE ON chatty_autonomous_actions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- RLS (Row Level Security) POLICIES
-- =====================================================

-- Enable RLS on all new tables
ALTER TABLE chatty_life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_simulation_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_autonomous_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_simulation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatty_evolution_history ENABLE ROW LEVEL SECURITY;

-- Life events: Users can only access events for their own characters
CREATE POLICY "Users can access life events for their characters" ON chatty_life_events
    FOR ALL USING (
        character_id IN (
            SELECT id FROM chatty_characters WHERE user_id = auth.uid()
        )
    );

-- Simulation state: Users can only access state for their own characters
CREATE POLICY "Users can access simulation state for their characters" ON chatty_simulation_state
    FOR ALL USING (
        character_id IN (
            SELECT id FROM chatty_characters WHERE user_id = auth.uid()
        )
    );

-- Autonomous actions: Users can only access actions for their own characters
CREATE POLICY "Users can access autonomous actions for their characters" ON chatty_autonomous_actions
    FOR ALL USING (
        character_id IN (
            SELECT id FROM chatty_characters WHERE user_id = auth.uid()
        )
    );

-- Simulation history: Users can only access history for their own characters
CREATE POLICY "Users can access simulation history for their characters" ON chatty_simulation_history
    FOR ALL USING (
        character_id IN (
            SELECT id FROM chatty_characters WHERE user_id = auth.uid()
        )
    );

-- Evolution history: Users can only access history for their own characters
CREATE POLICY "Users can access evolution history for their characters" ON chatty_evolution_history
    FOR ALL USING (
        character_id IN (
            SELECT id FROM chatty_characters WHERE user_id = auth.uid()
        )
    );