const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'oracle-dev-secret-change-me';
const ACCESS_TTL = process.env.JWT_ACCESS_TTL || '1h';
const REFRESH_TTL_DAYS = Number(process.env.JWT_REFRESH_DAYS || 60);

function signAccessToken(user) {
    return jwt.sign(
        { sub: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: ACCESS_TTL }
    );
}

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueTokens(user) {
    const accessToken = signAccessToken(user);
    const refreshToken = crypto.randomBytes(48).toString('hex');
    const expires = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

    await db.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, hashToken(refreshToken), expires]
    );

    return { accessToken, refreshToken, expiresAt: expires };
}

async function rotateRefreshToken(oldRefreshToken) {
    const hash = hashToken(oldRefreshToken);
    const rows = await db.query(
        'SELECT * FROM refresh_tokens WHERE token_hash = $1 AND revoked_at IS NULL',
        [hash]
    );
    const row = rows.rows[0];
    if (!row) return null;
    if (new Date(row.expires_at) < new Date()) return null;

    await db.query(
        'UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE id = $1',
        [row.id]
    );

    const userRows = await db.query('SELECT id, username, email FROM users WHERE id = $1', [row.user_id]);
    const user = userRows.rows[0];
    if (!user) return null;
    return issueTokens(user);
}

async function revokeRefreshToken(refreshToken) {
    if (!refreshToken) return;
    await db.query(
        'UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1',
        [hashToken(refreshToken)]
    );
}

function authRequired(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    try {
        const payload = jwt.verify(token, JWT_SECRET);
        req.user = { id: payload.sub, username: payload.username, email: payload.email };
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

function optionalAuth(req, _res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
        try {
            const payload = jwt.verify(token, JWT_SECRET);
            req.user = { id: payload.sub, username: payload.username, email: payload.email };
        } catch {
            /* ignore */
        }
    }
    next();
}

function assertSelf(req, res, userId) {
    const id = Number(userId);
    if (!req.user || Number(req.user.id) !== id) {
        res.status(403).json({ error: 'Forbidden' });
        return false;
    }
    return true;
}

module.exports = {
    issueTokens,
    rotateRefreshToken,
    revokeRefreshToken,
    authRequired,
    optionalAuth,
    assertSelf,
    JWT_SECRET,
};
