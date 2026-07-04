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

// Thin shim so callers can keep using Postgres-style `$1, $2` placeholders
// and `RETURNING *`, since node:sqlite speaks `?` placeholders.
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
