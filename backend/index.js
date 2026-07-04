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

app.listen(PORT, () => {
    console.log(`Oracle Life Path API server is running on port ${PORT}`);
});
