# Family Care Platform

A comprehensive web platform connecting elderly users with their families, featuring daily health logging, AI-powered insights, and real-time communication.

## Project Structure

```
family-care-platform/
├── apps/
│   ├── backend/          # Fastify API server with JSON storage
│   ├── elderly-web/      # Next.js app for elderly users (simplified UI)
│   └── family-web/       # Next.js app for family members (full dashboard)
├── packages/
│   ├── ui/               # Shared UI components
│   ├── api-client/       # API client library
│   └── types/            # Shared TypeScript types
└── data/                 # JSON data storage (prototype)
```

## Features

### Core Features (MVP)
- **User Authentication**: JWT-based auth with role support (elderly, family, caregiver)
- **Daily Logging**: Mood tracking (1-5 scale), notes, activities, photos
- **Health Metrics**: Track vitals like blood pressure, heart rate, weight
- **AI Analysis**:
  - Mood trend detection
  - Inactivity alerts
  - Sentiment analysis on notes
  - Risk scoring
- **Notifications**: In-app notifications for insights and alerts
- **Differentiated UIs**:
  - Simplified interface for elderly users
  - Comprehensive dashboard for family members

### Future Enhancements
- Real-time messaging with WebSocket
- Push notifications
- Family pet and shared goals system
- Voice input for elderly users
- Mobile apps (React Native)
- Integration with health devices

## Tech Stack

### Backend
- **Runtime**: Node.js + TypeScript
- **Framework**: Fastify
- **Storage**: JSON files (prototype, will migrate to PostgreSQL)
- **Authentication**: JWT (@fastify/jwt)
- **Validation**: Zod

### Frontend (To be implemented)
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **State Management**: React Query + Zustand
- **UI Components**: Shadcn/ui

## Getting Started

### Prerequisites
- Node.js >= 18
- npm >= 9

### Installation

1. Clone and navigate to the project:
```bash
cd family-care-platform
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables for backend:
```bash
cd apps/backend
cp .env.example .env
# Edit .env and set your JWT_SECRET
```

4. Start the backend server:
```bash
npm run dev:backend
```

The API will be available at `http://localhost:3001`

### API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (requires auth)
- `PUT /api/auth/profile` - Update profile (requires auth)

#### Daily Records
- `POST /api/records` - Create daily record
- `GET /api/records/:id` - Get record by ID
- `GET /api/records/user/:userId` - Get user's records
- `GET /api/records/family/:familyId` - Get family's records
- `GET /api/records/user/:userId/mood-trend` - Get mood trend

#### Notifications
- `GET /api/notifications` - Get user's notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

#### AI Insights
- `GET /api/insights` - Get user's insights
- `POST /api/insights/analyze/:userId` - Trigger manual analysis
- `PUT /api/insights/:id/resolve` - Resolve insight

### Testing the API

Example: Register a new elderly user
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "grandma@example.com",
    "password": "securepass123",
    "fullName": "Mary Johnson",
    "role": "elderly",
    "dateOfBirth": "1950-05-15"
  }'
```

Example: Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "grandma@example.com",
    "password": "securepass123"
  }'
```

Example: Create daily record (requires token from login)
```bash
curl -X POST http://localhost:3001/api/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "familyId": "family-id",
    "recordDate": "2025-10-14",
    "moodScore": 4,
    "moodNotes": "Had a wonderful day with friends",
    "activities": [
      {"type": "exercise", "duration": 30, "notes": "Morning walk"}
    ]
  }'
```

## Development Roadmap

### Phase 1: Backend MVP (Current)
- [x] Project setup and structure
- [x] JSON-based storage system
- [x] Authentication service
- [x] Daily record CRUD
- [x] AI analysis (sentiment, patterns, inactivity)
- [x] Notification system
- [x] API routes

### Phase 2: Frontend MVP (Next)
- [ ] Elderly web interface
- [ ] Family web interface
- [ ] Shared UI components
- [ ] API client integration
- [ ] Basic data visualization

### Phase 3: Enhancement
- [ ] Real-time messaging
- [ ] Advanced AI insights
- [ ] Family features (pet, goals)
- [ ] Photo uploads
- [ ] Email notifications

### Phase 4: Production Ready
- [ ] Migrate to PostgreSQL
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Security hardening
- [ ] Performance optimization
- [ ] Mobile apps

## Data Storage

For the prototype, all data is stored in `data/store.json`. This file is created automatically on first run.

**Data Structure:**
- users
- profiles
- families
- familyMembers
- dailyRecords
- healthMetrics
- messages
- aiInsights
- notifications

## AI Analysis

The AI service performs the following analyses:

1. **Inactivity Detection**: Alerts if user hasn't checked in for 3+ days
2. **Mood Trend Analysis**: Detects declining mood patterns
3. **Sentiment Analysis**: Analyzes text notes for negative sentiment
4. **Risk Scoring**: Calculates overall risk based on multiple factors

Insights are automatically generated and family members are notified of critical alerts.

## Security Notes

This is a **prototype** with simplified security. For production:
- Use strong JWT secrets
- Implement refresh tokens
- Add rate limiting
- Use HTTPS
- Encrypt sensitive data
- Implement proper CORS policies
- Add input sanitization
- Use PostgreSQL with proper indexes
- Implement audit logging

## Contributing

This is a prototype project. Key areas for contribution:
- Frontend development (React/Next.js)
- Enhanced AI models
- Testing
- Documentation
- Security improvements

## License

MIT

## Contact

For questions or feedback, please open an issue on GitHub.
