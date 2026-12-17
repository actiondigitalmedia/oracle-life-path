const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');

const bcrypt = require('bcryptjs');
const db = require('./db');
const { getUtcOffsetHours } = require('./timezone');

const app = express();

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Helper function to call Python oracle CLI
function callOracleCLI(inputData) {
    return new Promise((resolve, reject) => {
        const cliPath = path.join(__dirname, 'oracle_cli.py');
        const python = spawn('python3', [cliPath]);
        let output = '';
        let errorOutput = '';

        python.stdin.write(JSON.stringify(inputData));
        python.stdin.end();

        python.stdout.on('data', (data) => {
            output += data.toString();
        });

        python.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        python.on('close', (code) => {
            if (code === 0) {
                try {
                    resolve(JSON.parse(output));
                } catch (e) {
                    reject(new Error(`Failed to parse Python output: ${e.message}`));
                }
            } else {
                reject(new Error(`Python CLI exited with code ${code}: ${errorOutput}`));
            }
        });
    });
}

// Geocode a place name (city, hospital, address) into coordinates.
// Uses OpenStreetMap's free Nominatim service - no API key required.
app.get('/api/geocode', async (req, res) => {
    const query = (req.query.q || '').trim();
    if (!query) {
        return res.status(400).json({ error: 'Query parameter q is required' });
    }

    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`;
        const response = await fetch(url, {
            headers: {
                // Nominatim's usage policy requires an identifying User-Agent
                'User-Agent': 'OracleLifePath/1.0 (personal spiritual profile app)'
            }
        });

        if (!response.ok) {
            throw new Error(`Geocoding service returned ${response.status}`);
        }

        const results = await response.json();
        const matches = results.map(r => ({
            display_name: r.display_name,
            latitude: parseFloat(r.lat),
            longitude: parseFloat(r.lon)
        }));

        res.status(200).json({ matches });
    } catch (error) {
        console.error('Geocode error:', error);
        res.status(500).json({ error: 'Failed to geocode location' });
    }
});

// Determine the UTC offset for a birth date/time given coordinates -
// so people don't have to know their own UTC offset (including historical
// DST rules on the actual birth date).
app.get('/api/timezone', (req, res) => {
    const { latitude, longitude, birth_date, birth_time } = req.query;

    if (!latitude || !longitude || !birth_date || !birth_time) {
        return res.status(400).json({ error: 'latitude, longitude, birth_date, and birth_time are required' });
    }

    try {
        const { timeZone, utcOffsetHours } = getUtcOffsetHours(
            parseFloat(latitude), parseFloat(longitude), birth_date, birth_time
        );
        res.status(200).json({ time_zone: timeZone, utc_offset_hours: utcOffsetHours });
    } catch (error) {
        console.error('Timezone lookup error:', error);
        res.status(500).json({ error: 'Failed to determine time zone' });
    }
});

// Routes
app.post('/api/register', async (req, res) => {
    const { username, password, email } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await db.query('INSERT INTO users (username, password_hash, email) VALUES ($1, $2, $3) RETURNING *', [username, hashedPassword, email]);
        res.status(201).json({ message: 'User registered successfully', user: newUser.rows[0] });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'User registration failed' });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await db.query('SELECT * FROM users WHERE username = $1', [username]);
        if (user.rows.length > 0) {
            const isMatch = await bcrypt.compare(password, user.rows[0].password_hash);
            if (isMatch) {
                res.status(200).json({ message: 'Login successful', userId: user.rows[0].id });
            } else {
                res.status(401).json({ error: 'Invalid credentials' });
            }
        } else {
            res.status(404).json({ error: 'User not found' });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Save or update user profile
app.post('/api/profile', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours } = req.body;
    try {
        const result = await db.query(`
            INSERT INTO user_profiles (user_id, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (user_id) DO UPDATE SET
                full_name = EXCLUDED.full_name,
                birth_date = EXCLUDED.birth_date,
                birth_time = EXCLUDED.birth_time,
                birth_location = EXCLUDED.birth_location,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                utc_offset_hours = EXCLUDED.utc_offset_hours,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `, [userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours]);
        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error('Profile save error:', error);
        res.status(500).json({ error: 'Failed to save profile' });
    }
});

// Numerology endpoint
app.post('/api/numerology', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, utc_offset_hours } = req.body;
    
    try {
        // Call Python oracle engine
        const local_birth = `${birth_date}T${birth_time}`;
        const inputData = {
            command: 'numerology',
            birth_data: {
                full_name,
                local_birth: local_birth,
                utc_offset_hours: utc_offset_hours || 0
            }
        };
        
        const numerologyData = await callOracleCLI(inputData);
        
        // Save to database if userId provided
        if (userId) {
            await db.query(`
                INSERT INTO numerology_readings (user_id, life_path, expression, soul_urge, personality, birthday)
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (user_id) DO UPDATE SET
                    life_path = EXCLUDED.life_path,
                    expression = EXCLUDED.expression,
                    soul_urge = EXCLUDED.soul_urge,
                    personality = EXCLUDED.personality,
                    birthday = EXCLUDED.birthday,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, numerologyData.life_path, numerologyData.expression, numerologyData.soul_urge, numerologyData.personality, numerologyData.birthday]);
        }
        
        res.status(200).json(numerologyData);
    } catch (error) {
        console.error('Numerology error:', error);
        res.status(500).json({ error: 'Failed to compute numerology' });
    }
});

// Western Astrology endpoint
app.post('/api/astrology', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, utc_offset_hours } = req.body;
    
    try {
        const local_birth = `${birth_date}T${birth_time}`;
        const inputData = {
            command: 'astrology',
            birth_data: {
                full_name,
                local_birth: local_birth,
                utc_offset_hours: utc_offset_hours || 0
            }
        };
        
        const astrologyData = await callOracleCLI(inputData);
        
        if (userId) {
            await db.query(`
                INSERT INTO astrology_readings (user_id, placements, aspects)
                VALUES ($1, $2, $3)
                ON CONFLICT (user_id) DO UPDATE SET
                    placements = EXCLUDED.placements,
                    aspects = EXCLUDED.aspects,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, JSON.stringify(astrologyData.placements), JSON.stringify(astrologyData.aspects)]);
        }
        
        res.status(200).json(astrologyData);
    } catch (error) {
        console.error('Astrology error:', error);
        res.status(500).json({ error: 'Failed to compute astrology' });
    }
});

// Jyotish (Vedic) Astrology endpoint
app.post('/api/jyotish', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, utc_offset_hours, ayanamsha } = req.body;
    
    try {
        const local_birth = `${birth_date}T${birth_time}`;
        const inputData = {
            command: 'jyotish',
            birth_data: {
                full_name,
                local_birth: local_birth,
                utc_offset_hours: utc_offset_hours || 0
            },
            ayanamsha: ayanamsha || 'lahiri'
        };
        
        const jyotishData = await callOracleCLI(inputData);
        
        if (userId) {
            await db.query(`
                INSERT INTO jyotish_readings (user_id, ayanamsha_used, placements, aspects, nakshatras)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (user_id) DO UPDATE SET
                    ayanamsha_used = EXCLUDED.ayanamsha_used,
                    placements = EXCLUDED.placements,
                    aspects = EXCLUDED.aspects,
                    nakshatras = EXCLUDED.nakshatras,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, jyotishData.ayanamsha_used, JSON.stringify(jyotishData.placements), JSON.stringify(jyotishData.aspects), JSON.stringify(jyotishData.nakshatras)]);
        }
        
        res.status(200).json(jyotishData);
    } catch (error) {
        console.error('Jyotish error:', error);
        res.status(500).json({ error: 'Failed to compute Jyotish astrology' });
    }
});

// Human Design endpoint
app.post('/api/human-design', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, utc_offset_hours } = req.body;
    
    try {
        const local_birth = `${birth_date}T${birth_time}`;
        const inputData = {
            command: 'human_design',
            birth_data: {
                full_name,
                local_birth: local_birth,
                utc_offset_hours: utc_offset_hours || 0
            }
        };
        
        const hdData = await callOracleCLI(inputData);
        
        if (userId) {
            await db.query(`
                INSERT INTO human_design_readings (user_id, type, strategy, authority, profile, personality_gates, design_gates)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    type = EXCLUDED.type,
                    strategy = EXCLUDED.strategy,
                    authority = EXCLUDED.authority,
                    profile = EXCLUDED.profile,
                    personality_gates = EXCLUDED.personality_gates,
                    design_gates = EXCLUDED.design_gates,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, hdData.type, hdData.strategy, hdData.authority, hdData.profile, JSON.stringify(hdData.personality_gates), JSON.stringify(hdData.design_gates)]);
        }
        
        res.status(200).json(hdData);
    } catch (error) {
        console.error('Human Design error:', error);
        res.status(500).json({ error: 'Failed to compute Human Design' });
    }
});

// Get dosha questionnaire
app.get('/api/dosha/questions', async (req, res) => {
    try {
        const inputData = { command: 'dosha_questions' };
        const questions = await callOracleCLI(inputData);
        res.status(200).json(questions);
    } catch (error) {
        console.error('Dosha questions error:', error);
        res.status(500).json({ error: 'Failed to get dosha questions' });
    }
});

// Submit dosha answers and get results
app.post('/api/dosha', async (req, res) => {
    const { userId, answers } = req.body;
    
    try {
        const inputData = {
            command: 'doshas',
            answers
        };
        
        const doshaData = await callOracleCLI(inputData);
        
        if (userId) {
            await db.query(`
                INSERT INTO dosha_readings (user_id, vata_score, pitta_score, kapha_score, dominant_dosha, secondary_dosha, questionnaire_answers)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    vata_score = EXCLUDED.vata_score,
                    pitta_score = EXCLUDED.pitta_score,
                    kapha_score = EXCLUDED.kapha_score,
                    dominant_dosha = EXCLUDED.dominant_dosha,
                    secondary_dosha = EXCLUDED.secondary_dosha,
                    questionnaire_answers = EXCLUDED.questionnaire_answers,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, doshaData.scores.vata, doshaData.scores.pitta, doshaData.scores.kapha, doshaData.dominant, doshaData.secondary, JSON.stringify(answers)]);
        }
        
        res.status(200).json(doshaData);
    } catch (error) {
        console.error('Dosha assessment error:', error);
        res.status(500).json({ error: 'Failed to assess dosha' });
    }
});

// Build complete profile (all systems)
app.post('/api/profile/complete', async (req, res) => {
    const { userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours, tarot_seed } = req.body;
    
    try {
        // Save profile first
        await db.query(`
            INSERT INTO user_profiles (user_id, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT (user_id) DO UPDATE SET
                full_name = EXCLUDED.full_name,
                birth_date = EXCLUDED.birth_date,
                birth_time = EXCLUDED.birth_time,
                birth_location = EXCLUDED.birth_location,
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                utc_offset_hours = EXCLUDED.utc_offset_hours,
                updated_at = CURRENT_TIMESTAMP
        `, [userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours]);
        
        // Build complete profile
        const local_birth = `${birth_date}T${birth_time}`;
        const inputData = {
            command: 'build_profile',
            birth_data: {
                full_name,
                local_birth: local_birth,
                utc_offset_hours: utc_offset_hours || 0,
                latitude,
                longitude
            },
            tarot_seed
        };
        
        const completeProfile = await callOracleCLI(inputData);
        
        // Save individual components
        // Numerology
        await db.query(`
            INSERT INTO numerology_readings (user_id, life_path, expression, soul_urge, personality, birthday)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (user_id) DO UPDATE SET
                life_path = EXCLUDED.life_path,
                expression = EXCLUDED.expression,
                soul_urge = EXCLUDED.soul_urge,
                personality = EXCLUDED.personality,
                birthday = EXCLUDED.birthday,
                updated_at = CURRENT_TIMESTAMP
        `, [userId, completeProfile.numerology.life_path, completeProfile.numerology.expression, completeProfile.numerology.soul_urge, completeProfile.numerology.personality, completeProfile.numerology.birthday]);
        
        // Astrology
        await db.query(`
            INSERT INTO astrology_readings (user_id, placements, aspects)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id) DO UPDATE SET
                placements = EXCLUDED.placements,
                aspects = EXCLUDED.aspects,
                updated_at = CURRENT_TIMESTAMP
        `, [userId, JSON.stringify(completeProfile.astrology.placements), JSON.stringify(completeProfile.astrology.aspects)]);
        
        // Human Design
        await db.query(`
            INSERT INTO human_design_readings (user_id, type, strategy, authority, profile, personality_gates, design_gates)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (user_id) DO UPDATE SET
                type = EXCLUDED.type,
                strategy = EXCLUDED.strategy,
                authority = EXCLUDED.authority,
                profile = EXCLUDED.profile,
                personality_gates = EXCLUDED.personality_gates,
                design_gates = EXCLUDED.design_gates,
                updated_at = CURRENT_TIMESTAMP
        `, [userId, completeProfile.human_design.type, completeProfile.human_design.strategy, completeProfile.human_design.authority, completeProfile.human_design.profile, JSON.stringify(completeProfile.human_design.personality_gates), JSON.stringify(completeProfile.human_design.design_gates)]);
        
        res.status(200).json(completeProfile);
    } catch (error) {
        console.error('Complete profile error:', error);
        res.status(500).json({ error: 'Failed to build complete profile' });
    }
});

// Get user's complete profile
app.get('/api/profile/:userId', async (req, res) => {
    const { userId } = req.params;
    
    try {
        const profile = await db.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
        const numerology = await db.query('SELECT * FROM numerology_readings WHERE user_id = $1', [userId]);
        const astrology = await db.query('SELECT * FROM astrology_readings WHERE user_id = $1', [userId]);
        const jyotish = await db.query('SELECT * FROM jyotish_readings WHERE user_id = $1', [userId]);
        const humanDesign = await db.query('SELECT * FROM human_design_readings WHERE user_id = $1', [userId]);
        const doshas = await db.query('SELECT * FROM dosha_readings WHERE user_id = $1', [userId]);
        
        res.status(200).json({
            profile: profile.rows[0] || null,
            numerology: numerology.rows[0] || null,
            astrology: astrology.rows[0] || null,
            jyotish: jyotish.rows[0] || null,
            humanDesign: humanDesign.rows[0] || null,
            doshas: doshas.rows[0] || null
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to retrieve profile' });
    }
});

function parseCliFailure(err) {
    const raw = String(err && err.message || '');
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
        try {
            return JSON.parse(raw.slice(start, end + 1));
        } catch (parseError) {
            return null;
        }
    }
    return null;
}

function parseStoredJson(value, fallback) {
    if (value == null) return fallback;
    if (typeof value === 'object') return value;
    try {
        return JSON.parse(value);
    } catch (parseError) {
        return fallback;
    }
}

function validReadingDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const utc = new Date(Date.UTC(year, month - 1, day));
    return utc.getUTCFullYear() === year
        && utc.getUTCMonth() === month - 1
        && utc.getUTCDate() === day;
}

function readOffsetHours(body, profileRow) {
    const raw = body.utc_offset_hours;
    const fromBody = raw === undefined || raw === null || raw === '' ? null : Number(raw);
    const chosen = Number.isFinite(fromBody)
        ? fromBody
        : Number(profileRow && profileRow.utc_offset_hours);
    if (!Number.isFinite(chosen) || chosen < -16 || chosen > 16) return null;
    return chosen;
}

function requireUserId(value) {
    const userId = Number(value);
    if (!Number.isInteger(userId) || userId <= 0) return null;
    return userId;
}

function astrologySnapshot(row) {
    if (!row) return null;
    const placements = parseStoredJson(row.placements, []);
    const aspects = parseStoredJson(row.aspects, []);
    if (!Array.isArray(placements) || placements.length === 0) return null;
    return { placements, aspects };
}

function numerologySnapshot(row) {
    if (!row) return null;
    return {
        life_path: row.life_path,
        expression: row.expression,
        soul_urge: row.soul_urge,
        personality: row.personality,
        birthday: row.birthday
    };
}

function doshaSnapshot(row) {
    if (!row || !row.dominant_dosha) return null;
    return {
        scores: {
            vata: row.vata_score,
            pitta: row.pitta_score,
            kapha: row.kapha_score
        },
        dominant: row.dominant_dosha,
        secondary: row.secondary_dosha
    };
}

function narrativeSnapshot(profileRow) {
    const snapshot = {};
    if (!profileRow) return snapshot;
    for (const key of ['talents', 'time_flies', 'service', 'abundance']) {
        const value = profileRow[key];
        if (typeof value === 'string' && value.trim()) snapshot[key] = value.trim();
    }
    return snapshot;
}

function presentReading(row) {
    if (!row) return { reading: null };
    const readingData = parseStoredJson(row.reading_data, {});
    const interpretationStatus = row.interpretation
        ? 'ready'
        : (readingData.interpretation_status || 'needs_key');
    return {
        reading: {
            reading_date: row.reading_date,
            reading_data: readingData,
            interpretation: row.interpretation || null,
            interpretation_status: interpretationStatus
        }
    };
}

let cardCatalogCache = null;

const INTERPRET_LIMIT = 20;
const INTERPRET_WINDOW_MS = 60 * 60 * 1000;
const interpretWindows = new Map();

function spreadKey(cards) {
    return JSON.stringify([...cards].map((card) => ({
        position: card.position,
        name: String(card.name || '').trim(),
        reversed: !!card.reversed
    })).sort((a, b) => String(a.position).localeCompare(String(b.position))));
}

function sameSpread(stored, incoming) {
    if (!Array.isArray(stored) || !Array.isArray(incoming)) return false;
    return spreadKey(stored) === spreadKey(incoming);
}

function allowPaidInterpret(userId) {
    const now = Date.now();
    const recent = (interpretWindows.get(userId) || []).filter((stamp) => now - stamp < INTERPRET_WINDOW_MS);
    if (recent.length >= INTERPRET_LIMIT) {
        interpretWindows.set(userId, recent);
        return false;
    }
    recent.push(now);
    interpretWindows.set(userId, recent);
    return true;
}

async function loadProfileForDaily(userId) {
    const profile = await db.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
    const numerology = await db.query('SELECT * FROM numerology_readings WHERE user_id = $1', [userId]);
    const astrology = await db.query('SELECT * FROM astrology_readings WHERE user_id = $1', [userId]);
    const doshas = await db.query('SELECT * FROM dosha_readings WHERE user_id = $1', [userId]);
    const profileRow = profile.rows[0] || null;
    return {
        profileRow,
        packetProfile: {
            ...narrativeSnapshot(profileRow),
            numerology: numerologySnapshot(numerology.rows[0]),
            astrology: astrologySnapshot(astrology.rows[0]),
            dosha: doshaSnapshot(doshas.rows[0])
        }
    };
}

app.get('/api/daily/cards', async (req, res) => {
    try {
        if (!cardCatalogCache) {
            cardCatalogCache = await callOracleCLI({ command: 'daily_cards' });
        }
        res.status(200).json(cardCatalogCache);
    } catch (error) {
        console.error('Daily cards error:', error);
        res.status(500).json({ error: 'Failed to load the card list' });
    }
});

app.get('/api/daily/:userId/history', async (req, res) => {
    const userId = requireUserId(req.params.userId);
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    try {
        const rows = await db.query(
            `SELECT reading_date, reading_data, interpretation
             FROM daily_readings
             WHERE user_id = $1 AND reading_type = $2
             ORDER BY reading_date DESC`,
            [userId, 'daily']
        );
        const days = rows.rows.map((row) => {
            const data = parseStoredJson(row.reading_data, {});
            return {
                reading_date: row.reading_date,
                interpretation_status: data.interpretation_status || (row.interpretation ? 'ready' : 'needs_key'),
                spread: Array.isArray(data.spread) ? data.spread : []
            };
        });
        res.status(200).json({ days });
    } catch (error) {
        console.error('Daily history error:', error);
        res.status(500).json({ error: 'Failed to load daily readings' });
    }
});

app.get('/api/daily/:userId', async (req, res) => {
    const userId = requireUserId(req.params.userId);
    const date = req.query.date;
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    if (!validReadingDate(date)) return res.status(400).json({ error: 'date is required' });

    try {
        const rows = await db.query(
            `SELECT reading_date, reading_data, interpretation
             FROM daily_readings
             WHERE user_id = $1 AND reading_date = $2 AND reading_type = $3`,
            [userId, date, 'daily']
        );
        res.status(200).json(presentReading(rows.rows[0]));
    } catch (error) {
        console.error('Daily read error:', error);
        res.status(500).json({ error: 'Failed to load this day' });
    }
});

app.post('/api/daily', async (req, res) => {
    const userId = requireUserId(req.body.userId);
    const date = req.body.date;
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    if (!validReadingDate(date)) return res.status(400).json({ error: 'date is required' });
    if (!Array.isArray(req.body.cards) || req.body.cards.length === 0) {
        return res.status(400).json({ error: 'Enter at least one card.' });
    }

    try {
        const user = await db.query('SELECT id FROM users WHERE id = $1', [userId]);
        if (!user.rows.length) return res.status(404).json({ error: 'User not found' });

        const loaded = await loadProfileForDaily(userId);
        const utcOffset = readOffsetHours(req.body, loaded.profileRow);
        if (utcOffset === null) {
            return res.status(400).json({ error: 'A UTC offset is required for this day.' });
        }
        if (!loaded.packetProfile.astrology) {
            return res.status(400).json({
                error: 'natal_chart_missing',
                message: 'Save your profile before a daily reading.',
                profile_path: '/profile'
            });
        }

        const existingRows = await db.query(
            `SELECT reading_date, reading_data, interpretation
             FROM daily_readings
             WHERE user_id = $1 AND reading_date = $2 AND reading_type = $3`,
            [userId, date, 'daily']
        );
        const existing = existingRows.rows[0];
        const existingData = existing ? parseStoredJson(existing.reading_data, {}) : null;
        if (existing && existing.interpretation && sameSpread(existingData.spread, req.body.cards)) {
            return res.status(200).json(presentReading(existing));
        }

        if (process.env.ANTHROPIC_API_KEY && !allowPaidInterpret(userId)) {
            return res.status(429).json({
                error: 'rate_limited',
                message: 'Too many readings in the last hour. Try again later.'
            });
        }

        const result = await callOracleCLI({
            command: 'daily_interpret',
            reading_date: date,
            utc_offset_hours: utcOffset,
            cards: req.body.cards,
            profile: loaded.packetProfile
        });

        const saved = await db.query(
            `INSERT INTO daily_readings (user_id, reading_date, reading_type, reading_data, interpretation)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id, reading_date, reading_type) DO UPDATE SET
                reading_data = EXCLUDED.reading_data,
                interpretation = COALESCE(EXCLUDED.interpretation, daily_readings.interpretation)
             RETURNING reading_date, reading_data, interpretation`,
            [
                userId,
                date,
                'daily',
                JSON.stringify(result.reading_data),
                result.interpretation
            ]
        );

        res.status(200).json(presentReading(saved.rows[0]));
    } catch (error) {
        const parsed = parseCliFailure(error);
        if (parsed && (parsed.error === 'natal_chart_missing' || parsed.error === 'invalid_spread')) {
            return res.status(400).json({
                error: parsed.error,
                message: parsed.message,
                profile_path: parsed.error === 'natal_chart_missing' ? '/profile' : undefined
            });
        }
        console.error('Daily reading error:', error);
        res.status(500).json({ error: 'Failed to save the daily reading' });
    }
});

app.listen(PORT, () => {
    console.log(`Oracle Life Path API server is running on port ${PORT}`);
});
