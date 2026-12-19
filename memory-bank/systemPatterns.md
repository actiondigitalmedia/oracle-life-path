# Oracle Life Path - System Patterns

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│    Nginx    │────▶│  Frontend   │
│             │     │  (reverse   │     │  (React)    │
└─────────────┘     │   proxy)    │     └─────────────┘
                    └──────┬──────┘
                           │ /api/*
                           ▼
                    ┌─────────────┐
                    │   Node.js   │
                    │  (Express)  │
                    └──────┬──────┘
                           │ spawn
                           ▼
                    ┌─────────────┐
                    │   Python    │
                    │  (oracle)   │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   SQLite    │
                    │  (storage)  │
                    └─────────────┘
```

## Data Flow: Profile Generation

1. **Frontend** (Profile.jsx) collects birth data
2. **API Request** POST /api/profile/complete
3. **Node.js** spawns Python CLI with JSON input
4. **Python Engine** calculates:
   - Numerology (name + birthdate algorithms)
   - Astrology (skyfield ephemeris → sign positions)
   - Human Design (gate wheel mapping → type/authority)
   - Tarot (seeded random draw)
5. **Interpretation Layer** adds meaning to raw data
6. **JSON Response** returned to Node.js
7. **Database Insert** saves all readings with interpretations
8. **API Response** returns complete profile to frontend
9. **Frontend** (Readings.jsx) displays formatted results

## Key Design Decisions

### Python CLI Pattern
- Node.js spawns Python as subprocess
- Communication via stdin/stdout JSON
- Allows Python's skyfield library for astronomy
- Avoids Node.js astronomy library limitations

### Interpretation Strategy
- Static JSON files with meanings
- No API calls to external AI services
- MIT-licensed data sources (human-design-py, vedic-astrology-reference)
- Interpretations stored in database alongside raw data

### Database Schema
- One table per reading type (numerology, astrology, human_design, etc.)
- User-based uniqueness constraints (one reading per user per type)
- JSON columns for complex nested data (placements, interpretations)
- Timestamps for created_at/updated_at

### Timezone Handling
- geo-tz library for historical timezone detection
- UTC offset calculated from coordinates + date
- Handles historical DST changes correctly

## Error Handling Patterns
- Python errors: caught and returned as JSON error objects
- Database errors: logged to PM2, generic error to client
- Frontend errors: displayed in UI error boxes

## Security Patterns
- Passwords hashed with bcrypt (10 rounds)
- Nginx security headers (HSTS, X-Frame-Options, etc.)
- No raw SQL - parameterized queries only
- Server tokens hidden

## Performance Patterns
- Vite production build with code splitting
- Nginx gzip compression
- SQLite WAL mode for concurrent reads
- PM2 process management with auto-restart
