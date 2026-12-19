# Oracle Life Path - Technical Context

## Technology Stack

### Frontend
- **Framework**: React 18 with Vite
- **Routing**: react-router-dom v6
- **Styling**: Custom CSS with CSS variables
- **Fonts**: Cormorant Garamond (headings), Inter (body)
- **Build**: Vite production build to `dist/`

### Backend
- **Runtime**: Node.js v22.x (required for node:sqlite)
- **Framework**: Express.js
- **Database**: SQLite via node:sqlite (experimental)
- **Auth**: bcryptjs for password hashing
- **Process Manager**: PM2

### Python Engine
- **Version**: Python 3.12.3
- **Virtual Environment**: `/home/sunshine_awakenings1/apps/oracle-life-path/venv`
- **Key Libraries**:
  - `skyfield` + `skyfield-data`: Astronomical ephemeris calculations
  - Standard library only for numerology

### Infrastructure
- **VPS**: Oracle Cloud (Ubuntu 24.04 LTS)
- **Web Server**: Nginx (reverse proxy + static files)
- **SSL**: Let's Encrypt via Certbot
- **Domain**: oraclelifepath.org (www canonical)

## File Structure
```
/home/sunshine_awakenings1/apps/oracle-life-path/
├── backend/
│   ├── index.js           # Express API server
│   ├── db.js              # SQLite database wrapper
│   ├── oracle_cli.py      # Python CLI interface
│   ├── schema.sqlite.sql  # Database schema
│   └── oracle_life_path.db # SQLite database file
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Root component + routing
│   │   ├── index.css      # Global styles
│   │   └── pages/         # Page components
│   ├── public/            # Static assets (logo.jpeg)
│   └── dist/              # Production build
├── files/oracle_engine/
│   └── oracle/
│       ├── systems/       # Calculation modules
│       ├── ephemeris/     # Skyfield provider
│       ├── interpretation/ # Static meanings
│       └── data/          # JSON interpretation files
├── venv/                  # Python virtual environment
└── memory-bank/           # Project documentation
```

## Development Setup
```bash
# Frontend
cd frontend && npm install && npm run dev

# Backend
cd backend && npm install
pm2 start npm --name oracle-backend -- start

# Python dependencies
source venv/bin/activate
pip install skyfield skyfield-data
```

## Key Configuration
- Backend port: 3000
- Nginx proxy: /api/* → localhost:3000
- Static files: /home/sunshine_awakenings1/apps/oracle-life-path/frontend/dist
- Database: /home/sunshine_awakenings1/apps/oracle-life-path/backend/oracle_life_path.db

## Dependencies
### Node.js (backend/package.json)
- express, body-parser, cors, bcryptjs, geo-tz

### Python (files/oracle_engine/requirements.txt)
- skyfield, skyfield-data
