const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = process.env.SQLITE_PATH || path.join(__dirname, 'oracle_life_path.db');
const isNewDb = !fs.existsSync(dbPath);

const sqlite = new DatabaseSync(dbPath);
sqlite.exec('PRAGMA foreign_keys = ON;');

if (isNewDb) {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sqlite.sql'), 'utf8');
    sqlite.exec(schema);
}

function migrate() {
    const stmts = [
        `CREATE UNIQUE INDEX IF NOT EXISTS idx_dharma_assessments_user_unique ON dharma_assessments(user_id)`,
        `CREATE TABLE IF NOT EXISTS refresh_tokens (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            revoked_at TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash)`,
        `CREATE TABLE IF NOT EXISTS cultural_zodiac_readings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            chinese TEXT,
            mayan TEXT,
            druidic TEXT,
            egyptian TEXT,
            llm_interpretation TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS master_profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
            llm_interpretation TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`,
    ];

    for (const sql of stmts) {
        try {
            sqlite.exec(sql);
        } catch (err) {
            console.warn('migrate skip:', err.message);
        }
    }

    // Column adds for older DBs
    const alters = [
        `ALTER TABLE users ADD COLUMN email_verified_at TEXT`,
        `ALTER TABLE users ADD COLUMN marketing_opt_in INTEGER DEFAULT 0`,
        `ALTER TABLE jyotish_readings ADD COLUMN llm_interpretation TEXT`,
        `ALTER TABLE dosha_readings ADD COLUMN llm_interpretation TEXT`,
        `ALTER TABLE dharma_assessments ADD COLUMN llm_interpretation TEXT`,
    ];
    for (const sql of alters) {
        try {
            sqlite.exec(sql);
        } catch (err) {
            if (!String(err.message).includes('duplicate column')) {
                console.warn('alter skip:', err.message);
            }
        }
    }
}

migrate();

function toSqlitePlaceholders(sql) {
    return sql.replace(/\$\d+/g, '?');
}

async function query(sql, params = []) {
    const converted = toSqlitePlaceholders(sql);
    const stmt = sqlite.prepare(converted);
    const normalized = converted.trim().toUpperCase();

    if (normalized.startsWith('SELECT') || normalized.includes('RETURNING')) {
        return { rows: stmt.all(...params) };
    }

    stmt.run(...params);
    return { rows: [] };
}

module.exports = { query };
