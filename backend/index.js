require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const rateLimit = require('express-rate-limit');

const bcrypt = require('bcryptjs');
const db = require('./db');
const { getUtcOffsetHours } = require('./timezone');
const {
    generateAllInterpretations,
    generateDoshaInterpretation,
    generateDharmaInterpretation,
    cleanLlmText,
} = require('./llm');
const {
    issueTokens,
    rotateRefreshToken,
    revokeRefreshToken,
    authRequired,
    assertSelf,
} = require('./auth');

const app = express();
app.set('trust proxy', 1);

const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'https://www.oraclelifepath.org,https://oraclelifepath.org,http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, cb) {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
        return cb(null, false);
    },
    credentials: true,
}));
app.use(bodyParser.json());

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
});
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Helper function to call Python oracle CLI
function callOracleCLI(inputData) {
    return new Promise((resolve, reject) => {
        const cliPath = path.join(__dirname, 'oracle_cli.py');
        const pythonPath = path.join(__dirname, '..', 'venv', 'bin', 'python3');
        const python = spawn(pythonPath, [cliPath]);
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
app.post('/api/register', authLimiter, async (req, res) => {
    const { username, password, email, marketing_opt_in } = req.body;
    if (!email || !String(email).includes('@')) {
        return res.status(400).json({ error: 'A valid email address is required' });
    }
    if (!username || !password || String(password).length < 6) {
        return res.status(400).json({ error: 'Username and password (min 6 chars) are required' });
    }
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await db.query(
            'INSERT INTO users (username, password_hash, email, marketing_opt_in) VALUES ($1, $2, $3, $4) RETURNING *',
            [username, hashedPassword, String(email).trim().toLowerCase(), marketing_opt_in ? 1 : 0]
        );
        const user = newUser.rows[0];
        delete user.password_hash;
        const tokens = await issueTokens(user);
        res.status(201).json({
            message: 'User registered successfully',
            user,
            userId: user.id,
            token: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        });
    } catch (error) {
        console.error('Registration error:', error);
        const msg = String(error.message || '');
        if (msg.includes('UNIQUE')) {
            return res.status(409).json({ error: 'Username or email already in use' });
        }
        res.status(500).json({ error: 'User registration failed' });
    }
});

app.post('/api/login', authLimiter, async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await db.query('SELECT * FROM users WHERE username = $1', [username]);
        if (user.rows.length > 0) {
            const isMatch = await bcrypt.compare(password, user.rows[0].password_hash);
            if (isMatch) {
                const u = user.rows[0];
                const tokens = await issueTokens({ id: u.id, username: u.username, email: u.email });
                res.status(200).json({
                    message: 'Login successful',
                    userId: u.id,
                    token: tokens.accessToken,
                    refreshToken: tokens.refreshToken,
                });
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

app.post('/api/auth/refresh', authLimiter, async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) return res.status(400).json({ error: 'refreshToken required' });
        const tokens = await rotateRefreshToken(refreshToken);
        if (!tokens) return res.status(401).json({ error: 'Invalid refresh token' });
        res.status(200).json({
            token: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        });
    } catch (error) {
        console.error('Refresh error:', error);
        res.status(500).json({ error: 'Token refresh failed' });
    }
});

app.post('/api/auth/logout', async (req, res) => {
    try {
        await revokeRefreshToken(req.body?.refreshToken);
        res.status(200).json({ ok: true });
    } catch (error) {
        res.status(200).json({ ok: true });
    }
});

app.get('/api/config/public', (_req, res) => {
    res.json({
        cashAppCashtag: process.env.CASH_APP_CASHTAG || '',
        cashAppLink: process.env.CASH_APP_LINK || '',
        donationsEnabled: true,
    });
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
                INSERT INTO numerology_readings (user_id, life_path, expression, soul_urge, personality, birthday, life_path_interpretation, expression_interpretation, soul_urge_interpretation)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                ON CONFLICT (user_id) DO UPDATE SET
                    life_path = EXCLUDED.life_path,
                    expression = EXCLUDED.expression,
                    soul_urge = EXCLUDED.soul_urge,
                    personality = EXCLUDED.personality,
                    birthday = EXCLUDED.birthday,
                    life_path_interpretation = EXCLUDED.life_path_interpretation,
                    expression_interpretation = EXCLUDED.expression_interpretation,
                    soul_urge_interpretation = EXCLUDED.soul_urge_interpretation,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, numerologyData.life_path, numerologyData.expression, numerologyData.soul_urge, numerologyData.personality, numerologyData.birthday, JSON.stringify(numerologyData.life_path_interpretation), numerologyData.expression_interpretation, numerologyData.soul_urge_interpretation]);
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
                INSERT INTO astrology_readings (user_id, placements, aspects, interpretations)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (user_id) DO UPDATE SET
                    placements = EXCLUDED.placements,
                    aspects = EXCLUDED.aspects,
                    interpretations = EXCLUDED.interpretations,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, JSON.stringify(astrologyData.placements), JSON.stringify(astrologyData.aspects), JSON.stringify(astrologyData.interpretations)]);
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
                INSERT INTO jyotish_readings (user_id, ayanamsha_used, placements, aspects, nakshatras, interpretations, nakshatra_interpretation)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    ayanamsha_used = EXCLUDED.ayanamsha_used,
                    placements = EXCLUDED.placements,
                    aspects = EXCLUDED.aspects,
                    nakshatras = EXCLUDED.nakshatras,
                    interpretations = EXCLUDED.interpretations,
                    nakshatra_interpretation = EXCLUDED.nakshatra_interpretation,
                    updated_at = CURRENT_TIMESTAMP
            `, [userId, jyotishData.ayanamsha_used, JSON.stringify(jyotishData.placements), JSON.stringify(jyotishData.aspects), JSON.stringify(jyotishData.nakshatras), JSON.stringify(jyotishData.interpretations), JSON.stringify(jyotishData.nakshatra_interpretation)]);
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
// Accepts either engine-style answers OR client-scored Base44 quiz payload
app.post('/api/dosha', authRequired, async (req, res) => {
    const { userId, answers, scores, dominant, secondary } = req.body;
    if (userId && !assertSelf(req, res, userId)) return;
    
    try {
        let doshaData;

        if (scores && (scores.Vata != null || scores.vata != null)) {
            const vata = Number(scores.Vata ?? scores.vata ?? 0);
            const pitta = Number(scores.Pitta ?? scores.pitta ?? 0);
            const kapha = Number(scores.Kapha ?? scores.kapha ?? 0);
            const ranked = [
                ['Vata', vata],
                ['Pitta', pitta],
                ['Kapha', kapha],
            ].sort((a, b) => b[1] - a[1]);
            doshaData = {
                scores: { vata, pitta, kapha },
                dominant: dominant || ranked[0][0],
                secondary: secondary || ranked[1][0],
            };
        } else {
            const inputData = {
                command: 'doshas',
                answers
            };
            doshaData = await callOracleCLI(inputData);
        }
        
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
            `, [
                userId,
                doshaData.scores.vata,
                doshaData.scores.pitta,
                doshaData.scores.kapha,
                doshaData.dominant,
                doshaData.secondary,
                JSON.stringify(answers || {}),
            ]);

            setImmediate(async () => {
                try {
                    const profile = (await db.query(
                        'SELECT full_name FROM user_profiles WHERE user_id = $1',
                        [userId]
                    )).rows[0];
                    const fullName = profile?.full_name || 'Friend';
                    const text = await generateDoshaInterpretation(doshaData, fullName);
                    if (text) {
                        await db.query(
                            'UPDATE dosha_readings SET llm_interpretation = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
                            [text, userId]
                        );
                        console.log('Dosha LLM interpretation saved for user', userId);
                    }
                } catch (err) {
                    console.error('Dosha LLM enrich error (non-fatal):', err);
                }
            });
        }
        
        res.status(200).json(doshaData);
    } catch (error) {
        console.error('Dosha assessment error:', error);
        res.status(500).json({ error: 'Failed to assess dosha' });
    }
});

// Dharma archetype assessment (Base44 quiz)
app.post('/api/dharma', authRequired, async (req, res) => {
    const {
        userId,
        archetype,
        scores,
        answers,
        purpose_statement,
        key_strengths,
        recommended_path,
    } = req.body;

    if (!userId) {
        return res.status(400).json({ error: 'userId is required' });
    }
    if (!assertSelf(req, res, userId)) return;

    try {
        const payload = JSON.stringify({
            archetype: archetype || null,
            scores: scores || {},
            answers: answers || [],
        });

        await db.query(`
            INSERT INTO dharma_assessments (user_id, questionnaire_answers, purpose_statement, key_strengths, recommended_path)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (user_id) DO UPDATE SET
                questionnaire_answers = EXCLUDED.questionnaire_answers,
                purpose_statement = EXCLUDED.purpose_statement,
                key_strengths = EXCLUDED.key_strengths,
                recommended_path = EXCLUDED.recommended_path,
                updated_at = CURRENT_TIMESTAMP
        `, [
            userId,
            payload,
            purpose_statement || '',
            JSON.stringify(key_strengths || []),
            recommended_path || '',
        ]);

        const dharmaData = {
            archetype,
            purpose_statement,
            key_strengths,
            recommended_path,
            scores,
        };

        setImmediate(async () => {
            try {
                const profile = (await db.query(
                    'SELECT full_name FROM user_profiles WHERE user_id = $1',
                    [userId]
                )).rows[0];
                const num = (await db.query(
                    'SELECT life_path, expression, soul_urge FROM numerology_readings WHERE user_id = $1',
                    [userId]
                )).rows[0];
                const hd = (await db.query(
                    'SELECT type, strategy, authority, profile FROM human_design_readings WHERE user_id = $1',
                    [userId]
                )).rows[0];
                const dosha = (await db.query(
                    'SELECT dominant_dosha, secondary_dosha, vata_score, pitta_score, kapha_score FROM dosha_readings WHERE user_id = $1',
                    [userId]
                )).rows[0];
                const fullName = profile?.full_name || 'Friend';
                const chartSummary = {
                    numerology: num || null,
                    human_design: hd || null,
                    dosha: dosha || null,
                };
                const text = await generateDharmaInterpretation(dharmaData, fullName, chartSummary);
                if (text) {
                    await db.query(
                        'UPDATE dharma_assessments SET llm_interpretation = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
                        [text, userId]
                    );
                    console.log('Dharma LLM interpretation saved for user', userId);
                }
            } catch (err) {
                console.error('Dharma LLM enrich error (non-fatal):', err);
            }
        });

        res.status(200).json({
            ok: true,
            archetype,
            purpose_statement,
            key_strengths,
            recommended_path,
            llm_status: 'generating',
        });
    } catch (error) {
        console.error('Dharma assessment error:', error);
        res.status(500).json({ error: 'Failed to save dharma assessment' });
    }
});

// Build complete profile (all systems)
app.post('/api/profile/complete', authRequired, async (req, res) => {
    const { userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours, tarot_seed } = req.body;
    if (!assertSelf(req, res, userId)) return;
    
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

        // Sidereal (Jyotish) chart for teaser + Readings — run after tropical build
        let jyotishData = null;
        try {
            jyotishData = await callOracleCLI({
                command: 'jyotish',
                birth_data: {
                    full_name,
                    local_birth: local_birth,
                    utc_offset_hours: utc_offset_hours || 0,
                    latitude,
                    longitude,
                },
                ayanamsha: 'lahiri',
            });
            await db.query(`
                INSERT INTO jyotish_readings (user_id, ayanamsha_used, placements, aspects, nakshatras, interpretations, nakshatra_interpretation)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                ON CONFLICT (user_id) DO UPDATE SET
                    ayanamsha_used = EXCLUDED.ayanamsha_used,
                    placements = EXCLUDED.placements,
                    aspects = EXCLUDED.aspects,
                    nakshatras = EXCLUDED.nakshatras,
                    interpretations = EXCLUDED.interpretations,
                    nakshatra_interpretation = EXCLUDED.nakshatra_interpretation,
                    updated_at = CURRENT_TIMESTAMP
            `, [
                userId,
                jyotishData.ayanamsha_used,
                JSON.stringify(jyotishData.placements),
                JSON.stringify(jyotishData.aspects),
                JSON.stringify(jyotishData.nakshatras),
                JSON.stringify(jyotishData.interpretations),
                JSON.stringify(jyotishData.nakshatra_interpretation),
            ]);
        } catch (jyErr) {
            console.error('Jyotish during complete profile (non-fatal):', jyErr);
        }

        const sunFrom = (placements) => {
            if (!Array.isArray(placements)) return null;
            const sun = placements.find((p) => (p.body || p.name || '').toLowerCase() === 'sun');
            return sun?.sign || null;
        };
        const tropical_sun = sunFrom(completeProfile.astrology?.placements);
        const sidereal_sun = sunFrom(jyotishData?.placements);
        
        // Save individual components
        // Numerology (with interpretations)
        await db.query(`
            INSERT INTO numerology_readings (user_id, life_path, expression, soul_urge, personality, birthday, life_path_interpretation, expression_interpretation, soul_urge_interpretation)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (user_id) DO UPDATE SET
                life_path = EXCLUDED.life_path,
                expression = EXCLUDED.expression,
                soul_urge = EXCLUDED.soul_urge,
                personality = EXCLUDED.personality,
                birthday = EXCLUDED.birthday,
                life_path_interpretation = EXCLUDED.life_path_interpretation,
                expression_interpretation = EXCLUDED.expression_interpretation,
                soul_urge_interpretation = EXCLUDED.soul_urge_interpretation,
                updated_at = CURRENT_TIMESTAMP
        `, [
            userId, 
            completeProfile.numerology.life_path, 
            completeProfile.numerology.expression, 
            completeProfile.numerology.soul_urge, 
            completeProfile.numerology.personality, 
            completeProfile.numerology.birthday,
            JSON.stringify(completeProfile.numerology.life_path_interpretation),
            completeProfile.numerology.expression_interpretation,
            completeProfile.numerology.soul_urge_interpretation
        ]);
        
        // Astrology (with interpretations)
        await db.query(`
            INSERT INTO astrology_readings (user_id, placements, aspects, interpretations)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (user_id) DO UPDATE SET
                placements = EXCLUDED.placements,
                aspects = EXCLUDED.aspects,
                interpretations = EXCLUDED.interpretations,
                updated_at = CURRENT_TIMESTAMP
        `, [
            userId, 
            JSON.stringify(completeProfile.astrology.placements), 
            JSON.stringify(completeProfile.astrology.aspects),
            JSON.stringify(completeProfile.astrology.interpretations)
        ]);
        
        // Human Design (with interpretations)
        await db.query(`
            INSERT INTO human_design_readings (user_id, type, strategy, authority, profile, personality_gates, design_gates, defined_centers, undefined_centers, type_interpretation, authority_interpretation, profile_interpretation, center_interpretations)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            ON CONFLICT (user_id) DO UPDATE SET
                type = EXCLUDED.type,
                strategy = EXCLUDED.strategy,
                authority = EXCLUDED.authority,
                profile = EXCLUDED.profile,
                personality_gates = EXCLUDED.personality_gates,
                design_gates = EXCLUDED.design_gates,
                defined_centers = EXCLUDED.defined_centers,
                undefined_centers = EXCLUDED.undefined_centers,
                type_interpretation = EXCLUDED.type_interpretation,
                authority_interpretation = EXCLUDED.authority_interpretation,
                profile_interpretation = EXCLUDED.profile_interpretation,
                center_interpretations = EXCLUDED.center_interpretations,
                updated_at = CURRENT_TIMESTAMP
        `, [
            userId, 
            completeProfile.human_design.type, 
            completeProfile.human_design.strategy, 
            completeProfile.human_design.authority, 
            completeProfile.human_design.profile, 
            JSON.stringify(completeProfile.human_design.personality_gates), 
            JSON.stringify(completeProfile.human_design.design_gates),
            JSON.stringify(completeProfile.human_design.defined_centers),
            JSON.stringify(completeProfile.human_design.undefined_centers),
            JSON.stringify(completeProfile.human_design.type_interpretation),
            JSON.stringify(completeProfile.human_design.authority_interpretation),
            JSON.stringify(completeProfile.human_design.profile_interpretation),
            JSON.stringify(completeProfile.human_design.center_interpretations)
        ]);

        // Cultural zodiacs (Chinese, Mayan, Druidic, Egyptian)
        if (completeProfile.cultural_zodiacs) {
            const cz = completeProfile.cultural_zodiacs;
            await db.query(`
                INSERT INTO cultural_zodiac_readings (user_id, chinese, mayan, druidic, egyptian)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (user_id) DO UPDATE SET
                    chinese = EXCLUDED.chinese,
                    mayan = EXCLUDED.mayan,
                    druidic = EXCLUDED.druidic,
                    egyptian = EXCLUDED.egyptian,
                    updated_at = CURRENT_TIMESTAMP
            `, [
                userId,
                JSON.stringify(cz.chinese || {}),
                JSON.stringify(cz.mayan || {}),
                JSON.stringify(cz.druidic || {}),
                JSON.stringify(cz.egyptian || {}),
            ]);
        }
        
        // Respond immediately with static readings — LLM enrichments run in background
        // so the profile form doesn't appear frozen for 40–60 seconds.
        res.status(200).json({
            ...completeProfile,
            jyotish: jyotishData,
            tropical_sun,
            sidereal_sun,
            llm_status: 'generating'
        });

        // Fire-and-forget LLM enrichment (errors logged, never crash the request)
        setImmediate(async () => {
            try {
                console.log('Generating LLM interpretations for:', full_name);
                const existingDosha = (await db.query(
                    'SELECT * FROM dosha_readings WHERE user_id = $1',
                    [userId]
                )).rows[0];
                const existingDharma = (await db.query(
                    'SELECT * FROM dharma_assessments WHERE user_id = $1',
                    [userId]
                )).rows[0];
                let dharmaExtras = null;
                if (existingDharma) {
                    let answersPayload = {};
                    try {
                        answersPayload = typeof existingDharma.questionnaire_answers === 'string'
                            ? JSON.parse(existingDharma.questionnaire_answers)
                            : (existingDharma.questionnaire_answers || {});
                    } catch { /* ignore */ }
                    let keyStrengths = existingDharma.key_strengths;
                    if (typeof keyStrengths === 'string') {
                        try { keyStrengths = JSON.parse(keyStrengths); } catch { /* ignore */ }
                    }
                    dharmaExtras = {
                        archetype: answersPayload.archetype || null,
                        purpose_statement: existingDharma.purpose_statement,
                        key_strengths: keyStrengths,
                        recommended_path: existingDharma.recommended_path,
                        scores: answersPayload.scores || {},
                    };
                }
                const llmInterpretations = await generateAllInterpretations(completeProfile, full_name, {
                    jyotish: jyotishData,
                    cultural: completeProfile.cultural_zodiacs,
                    dosha: existingDosha ? {
                        dominant: existingDosha.dominant_dosha,
                        secondary: existingDosha.secondary_dosha,
                        scores: {
                            vata: existingDosha.vata_score,
                            pitta: existingDosha.pitta_score,
                            kapha: existingDosha.kapha_score,
                        },
                    } : null,
                    dharma: dharmaExtras,
                });

                if (llmInterpretations.numerology_llm_interpretation) {
                    await db.query(
                        'UPDATE numerology_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.numerology_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.astrology_llm_interpretation) {
                    await db.query(
                        'UPDATE astrology_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.astrology_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.human_design_llm_interpretation) {
                    await db.query(
                        'UPDATE human_design_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.human_design_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.jyotish_llm_interpretation) {
                    await db.query(
                        'UPDATE jyotish_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.jyotish_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.cultural_llm_interpretation) {
                    await db.query(
                        'UPDATE cultural_zodiac_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.cultural_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.dosha_llm_interpretation) {
                    await db.query(
                        'UPDATE dosha_readings SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.dosha_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.dharma_llm_interpretation) {
                    await db.query(
                        'UPDATE dharma_assessments SET llm_interpretation = $1 WHERE user_id = $2',
                        [llmInterpretations.dharma_llm_interpretation, userId]
                    );
                }
                if (llmInterpretations.master_llm_interpretation) {
                    await db.query(`
                        INSERT INTO master_profiles (user_id, llm_interpretation)
                        VALUES ($1, $2)
                        ON CONFLICT (user_id) DO UPDATE SET
                            llm_interpretation = EXCLUDED.llm_interpretation,
                            updated_at = CURRENT_TIMESTAMP
                    `, [userId, llmInterpretations.master_llm_interpretation]);
                }
                console.log('LLM interpretations saved successfully');
            } catch (llmError) {
                console.error('LLM interpretation error (non-fatal):', llmError);
            }
        });
    } catch (error) {
        console.error('Complete profile error:', error);
        res.status(500).json({ error: 'Failed to build complete profile' });
    }
});

// Get user's complete profile
app.get('/api/profile/:userId', authRequired, async (req, res) => {
    const { userId } = req.params;
    if (!assertSelf(req, res, userId)) return;
    
    try {
        const profile = await db.query('SELECT * FROM user_profiles WHERE user_id = $1', [userId]);
        const numerology = await db.query('SELECT * FROM numerology_readings WHERE user_id = $1', [userId]);
        const astrology = await db.query('SELECT * FROM astrology_readings WHERE user_id = $1', [userId]);
        const jyotish = await db.query('SELECT * FROM jyotish_readings WHERE user_id = $1', [userId]);
        const humanDesign = await db.query('SELECT * FROM human_design_readings WHERE user_id = $1', [userId]);
        const doshas = await db.query('SELECT * FROM dosha_readings WHERE user_id = $1', [userId]);
        const cultural = await db.query('SELECT * FROM cultural_zodiac_readings WHERE user_id = $1', [userId]);
        const master = await db.query('SELECT * FROM master_profiles WHERE user_id = $1', [userId]);
        const dharmaRow = await db.query('SELECT * FROM dharma_assessments WHERE user_id = $1', [userId]);
        const dharmaRaw = dharmaRow.rows[0] || null;
        let dharma = null;
        if (dharmaRaw) {
            let answersPayload = {};
            try {
                answersPayload = typeof dharmaRaw.questionnaire_answers === 'string'
                    ? JSON.parse(dharmaRaw.questionnaire_answers)
                    : (dharmaRaw.questionnaire_answers || {});
            } catch {
                answersPayload = {};
            }
            let keyStrengths = dharmaRaw.key_strengths;
            try {
                if (typeof keyStrengths === 'string') keyStrengths = JSON.parse(keyStrengths);
            } catch {
                /* keep string */
            }
            dharma = {
                ...dharmaRaw,
                archetype: answersPayload.archetype || null,
                scores: answersPayload.scores || null,
                key_strengths: keyStrengths,
            };
        }

        const scrub = (row, fields = ['llm_interpretation']) => {
            if (!row) return null;
            const out = { ...row };
            for (const f of fields) {
                if (out[f]) out[f] = cleanLlmText(out[f]);
            }
            return out;
        };

        const culturalRow = cultural.rows[0] || null;
        let culturalOut = scrub(culturalRow);
        if (culturalOut) {
            for (const key of ['chinese', 'mayan', 'druidic', 'egyptian']) {
                if (typeof culturalOut[key] === 'string') {
                    try { culturalOut[key] = JSON.parse(culturalOut[key]); } catch { /* keep */ }
                }
            }
        }
        
        res.status(200).json({
            profile: profile.rows[0] || null,
            numerology: scrub(numerology.rows[0]),
            astrology: scrub(astrology.rows[0]),
            jyotish: scrub(jyotish.rows[0]),
            humanDesign: scrub(humanDesign.rows[0]),
            doshas: scrub(doshas.rows[0]),
            dharma: scrub(dharma),
            cultural: culturalOut,
            master: scrub(master.rows[0]),
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to retrieve profile' });
    }
});

app.listen(PORT, () => {
    console.log(`Oracle Life Path API server is running on port ${PORT}`);
});
