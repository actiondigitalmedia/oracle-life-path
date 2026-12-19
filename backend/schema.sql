-- Oracle Life Path Database Schema
-- PostgreSQL schema for storing user profiles and their spiritual readings

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User profiles table (birth data)
CREATE TABLE IF NOT EXISTS user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    birth_date DATE NOT NULL,
    birth_time TIME NOT NULL,
    birth_location VARCHAR(255),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    utc_offset_hours DECIMAL(5, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Numerology readings
CREATE TABLE IF NOT EXISTS numerology_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    life_path INTEGER NOT NULL,
    expression INTEGER NOT NULL,
    soul_urge INTEGER NOT NULL,
    personality INTEGER NOT NULL,
    birthday INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Astrology readings (Western)
CREATE TABLE IF NOT EXISTS astrology_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    placements JSONB NOT NULL,
    aspects JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Jyotish astrology readings (Vedic)
CREATE TABLE IF NOT EXISTS jyotish_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    ayanamsha_used VARCHAR(50) DEFAULT 'lahiri',
    placements JSONB NOT NULL,
    aspects JSONB NOT NULL,
    nakshatras JSONB,
    dashas JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Human Design readings
CREATE TABLE IF NOT EXISTS human_design_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50),
    strategy VARCHAR(100),
    authority VARCHAR(100),
    profile VARCHAR(50),
    personality_gates JSONB,
    design_gates JSONB,
    centers JSONB,
    channels JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Ayurvedic dosha readings
CREATE TABLE IF NOT EXISTS dosha_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    vata_score INTEGER DEFAULT 0,
    pitta_score INTEGER DEFAULT 0,
    kapha_score INTEGER DEFAULT 0,
    dominant_dosha VARCHAR(20),
    secondary_dosha VARCHAR(20),
    questionnaire_answers JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);

-- Dharma/purpose assessment
CREATE TABLE IF NOT EXISTS dharma_assessments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    questionnaire_answers JSONB,
    purpose_statement TEXT,
    key_strengths JSONB,
    recommended_path TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Daily readings (tarot, I Ching, etc.)
CREATE TABLE IF NOT EXISTS daily_readings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    reading_date DATE NOT NULL,
    reading_type VARCHAR(50) NOT NULL, -- 'tarot', 'iching', 'kabbalah', 'astrology'
    reading_data JSONB NOT NULL,
    interpretation TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, reading_date, reading_type)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_numerology_readings_user_id ON numerology_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_astrology_readings_user_id ON astrology_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_jyotish_readings_user_id ON jyotish_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_human_design_readings_user_id ON human_design_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_dosha_readings_user_id ON dosha_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_dharma_assessments_user_id ON dharma_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_readings_user_id ON daily_readings(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_readings_date ON daily_readings(reading_date);
