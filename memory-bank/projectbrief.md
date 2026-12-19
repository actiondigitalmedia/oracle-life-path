# Oracle Life Path - Project Brief

## Overview
Oracle Life Path is a spiritual profile web application that generates personalized readings based on multiple wisdom traditions. It combines numerology, Western astrology, Vedic/Jyotish astrology, Human Design, and Ayurvedic Dosha analysis into a unified spiritual profile.

## Core Requirements
1. **User Authentication**: Secure registration/login with bcrypt password hashing
2. **Birth Data Collection**: Full name, date, time, and location of birth with geocoding
3. **Multi-System Readings**: Generate readings from 5+ spiritual systems
4. **Interpretation Layer**: Provide meaningful interpretations, not just raw data
5. **Persistent Storage**: Save all readings to SQLite database
6. **Modern UI**: Wellness-themed responsive frontend

## Project Goals
- Provide accessible spiritual insights to users
- Combine ancient wisdom traditions with modern technology
- Create a beautiful, calming user experience
- Ensure accuracy through verified lookup tables (MIT-licensed sources)

## Success Criteria
- Users can generate complete spiritual profiles in under 10 seconds
- All readings include interpretive text explaining meanings
- Site is accessible via HTTPS at www.oraclelifepath.org
- Backend handles concurrent users without crashing

## Scope Boundaries
- No paid features (free for all users)
- No AI-generated interpretations (static interpretation data)
- No real-time chat or community features
- Focus on birth chart analysis, not predictive forecasting

## Timeline
- **Phase 1** (Complete): VPS setup, basic deployment
- **Phase 2** (Complete): Frontend restyling, domain/SSL configuration
- **Phase 3** (Complete): Human Design tables, interpretation data
- **Phase 4** (In Progress): Testing, refinement, Dosha questionnaire
