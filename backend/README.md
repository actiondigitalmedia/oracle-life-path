# Oracle Life Path Backend

A spiritual profile engine API that computes numerology, Western and Vedic astrology, Human Design, and Ayurvedic dosha profiles using local calculations (no paid APIs required).

## Architecture

- **Node.js/Express API** - RESTful endpoints for client applications
- **Python Oracle Engine** - Local calculation engine using Skyfield for ephemeris data
- **PostgreSQL** - User profile and reading storage

## Features Implemented

1. **Numerology** - Pythagorean chart (Life Path, Expression, Soul Urge, Personality, Birthday)
2. **Western Astrology** - Planetary placements, signs, aspects (conjunction, sextile, square, trine, opposition)
3. **Jyotish (Vedic) Astrology** - Sidereal positions with ayanamsha support (Lahiri, Raman, Fagan-Bradley), nakshatra calculation
4. **Human Design** - Gate and line activations from personality and design charts
5. **Ayurvedic Doshas** - Comprehensive questionnaire with 15 questions covering body type, digestion, sleep, emotional nature

## Setup

### Prerequisites

- Node.js 16+
- Python 3.8+
- PostgreSQL 12+

### Database Setup

1. Create the database:
```bash
createdb oracle_life_path
```

2. Run the schema:
```bash
psql oracle_life_path < schema.sql
```

### Backend Setup

1. Install Node.js dependencies:
```bash
cd backend
npm install
```

2. Install Python dependencies:
```bash
pip3 install --user skyfield skyfield-data anthropic
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. Start the server:
```bash
npm start
# or for development
npm run dev
```

## API Endpoints

### Authentication

- `POST /api/register` - Register new user
  - Body: `{ username, password, email }`
  
- `POST /api/login` - Login user
  - Body: `{ username, password }`
  - Returns: `{ message, userId }`

### Profile Management

- `POST /api/profile` - Save/update user birth data
  - Body: `{ userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours }`

- `GET /api/profile/:userId` - Get complete user profile
  - Returns: All readings (numerology, astrology, jyotish, human_design, doshas)

### Individual Systems

- `POST /api/numerology` - Calculate numerology
  - Body: `{ userId, full_name, birth_date, birth_time, utc_offset_hours }`
  - Returns: `{ life_path, expression, soul_urge, personality, birthday }`

- `POST /api/astrology` - Calculate Western astrology
  - Body: `{ userId, full_name, birth_date, birth_time, utc_offset_hours }`
  - Returns: `{ placements: [{body, sign, degree, retrograde}], aspects: [{a, b, kind, orb}] }`

- `POST /api/jyotish` - Calculate Vedic astrology
  - Body: `{ userId, full_name, birth_date, birth_time, utc_offset_hours, ayanamsha }`
  - Returns: Western astrology data plus `{ ayanamsha_used, nakshatras: {moon, moon_pada} }`

- `POST /api/human-design` - Calculate Human Design
  - Body: `{ userId, full_name, birth_date, birth_time, utc_offset_hours }`
  - Returns: `{ type, strategy, authority, profile, personality_gates, design_gates }`

- `GET /api/dosha/questions` - Get dosha questionnaire
  - Returns: Question object with prompts and options

- `POST /api/dosha` - Submit dosha answers
  - Body: `{ userId, answers: {question_id: chosen_option} }`
  - Returns: `{ scores: {vata, pitta, kapha}, dominant, secondary }`

### Complete Profile

- `POST /api/profile/complete` - Build and save complete profile (all systems)
  - Body: `{ userId, full_name, birth_date, birth_time, birth_location, latitude, longitude, utc_offset_hours, tarot_seed }`
  - Returns: Complete profile with numerology, astrology, human_design, and tarot

## Example Usage

### Register and Build Complete Profile

```bash
# Register
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "securepass", "email": "test@example.com"}'

# Build complete profile
curl -X POST http://localhost:3000/api/profile/complete \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "full_name": "John Doe",
    "birth_date": "1990-05-15",
    "birth_time": "10:30:00",
    "birth_location": "New York, NY",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "utc_offset_hours": -5.0
  }'

# Get profile
curl http://localhost:3000/api/profile/1
```

## Testing Python CLI Directly

You can test the Python oracle engine directly:

```bash
cd backend

# Numerology
echo '{"command": "numerology", "birth_data": {"full_name": "Test User", "local_birth": "1990-05-15T10:30:00", "utc_offset_hours": -5.0}}' | python3 oracle_cli.py

# Complete profile
echo '{"command": "build_profile", "birth_data": {"full_name": "Test User", "local_birth": "1990-05-15T10:30:00", "utc_offset_hours": -5.0}}' | python3 oracle_cli.py

# Dosha questions
echo '{"command": "dosha_questions"}' | python3 oracle_cli.py
```

## Database Schema

The database includes tables for:
- `users` - User accounts
- `user_profiles` - Birth data
- `numerology_readings` - Numerology charts
- `astrology_readings` - Western astrology
- `jyotish_readings` - Vedic astrology with nakshatras
- `human_design_readings` - Human Design charts
- `dosha_readings` - Ayurvedic constitution
- `dharma_assessments` - Life purpose assessments
- `daily_readings` - Tarot, I Ching, Kabbalah daily readings

## Notes

- **Human Design**: The gate wheel uses a sequential placeholder (1-64). For production accuracy, replace with the verified sequence from the MIT-licensed `human-design-py` project.
- **Ayanamsha**: Jyotish uses approximate ayanamsha values. For production, implement precise ephemeris-based calculation.
- **Time Zones**: The system uses UTC offset hours. For production, add `timezonefinder` to handle DST and historical zone changes correctly.
- **AI Interpretation**: The oracle engine includes an interpretation layer using Anthropic Claude for generating written readings. Set `ANTHROPIC_API_KEY` in `.env` to enable.

## Cost Structure

- **Calculations**: Free - all done locally using Skyfield (MIT-licensed)
- **Storage**: PostgreSQL - depends on your hosting
- **AI Interpretation**: Optional - Anthropic Claude API (only if you enable the synthesis layer)

## Next Steps

1. Add JWT authentication for secure sessions
2. Implement precise ephemeris-based ayanamsha for Jyotish
3. Add verified Human Design gate wheel sequence
4. Implement timezone handling with `timezonefinder`
5. Add Dharma/purpose questionnaire endpoint
6. Implement daily reading generation (tarot, I Ching, Kabbalah)
7. Add rate limiting and API key management
