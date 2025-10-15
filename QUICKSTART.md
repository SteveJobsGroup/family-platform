# Quick Start Guide

## Running the Applications

You now have three applications ready to run:

### 1. Backend API (Port 3001)
```bash
cd apps/backend
npm install
npm run dev
```
Visit: `http://localhost:3001`

### 2. Elderly Interface (Port 3002)
Large, simplified UI for elderly users
```bash
cd apps/elderly-web
npm install
npm run dev
```
Visit: `http://localhost:3002`

### 3. Family Dashboard (Port 3003)
Comprehensive monitoring dashboard for family members
```bash
cd apps/family-web
npm install
npm run dev
```
Visit: `http://localhost:3003`

## Features

### Elderly Interface (長者介面)
- **首頁**: Large buttons, simplified navigation
- **記錄心情**: Easy mood logging with emoji scale (1-5)
- **查看紀錄**: View past mood records
- **家人留言**: Read messages from family
- **健康紀錄**: Track health metrics (blood pressure, heart rate, etc.)

### Family Dashboard (家人儀表板)
- **Living Room Overview**: See all family members at a glance
- **Real-time Status**: Check mood, activity, and alerts
- **Activity Feed**: Recent records and updates
- **AI Insights**: Alerts and recommendations
- **Quick Actions**: Send messages, gifts, view reports

## UI Design Principles

### Elderly Interface
- Extra large fonts (20-40px)
- High contrast colors
- Large touch targets (60px+ buttons)
- Simple navigation (max 4-5 main sections)
- Emoji-based visual feedback
- Minimal cognitive load

### Family Interface
- Information-dense dashboard
- Quick overview cards
- Alert prioritization
- Data visualization
- Multi-member monitoring
- Action-oriented layout

## Next Steps

Currently using **mock data** for demonstration. To connect to the backend:

1. **Install dependencies**:
```bash
# Root
npm install

# Or install each app individually
cd apps/backend && npm install
cd apps/elderly-web && npm install
cd apps/family-web && npm install
```

2. **Create API client** (future enhancement):
```typescript
// packages/api-client/index.ts
// Will handle API calls to backend
```

3. **Replace mock data** with real API calls

## Architecture

```
Frontend (Port 3002, 3003)
    ↓
Backend API (Port 3001)
    ↓
JSON Storage (data/store.json)
```

## Technology Stack

- **Backend**: Fastify + TypeScript + JSON storage
- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **State**: Client-side React state (will add React Query)
- **Styling**: Tailwind CSS with custom elderly-friendly classes

## Demo Credentials (Future)

Once authentication is implemented:

**Elderly User**:
- Email: grandma@example.com
- Password: password123

**Family Member**:
- Email: son@example.com
- Password: password123

## Development Tips

1. Run all three terminals simultaneously to see the full system
2. Backend API documentation available at `http://localhost:3001`
3. Use browser dev tools to inspect responsive design
4. Test on mobile devices for better UX feedback

## Customization

### Elderly Interface Colors
Edit `apps/elderly-web/app/globals.css`:
```css
.elderly-button {
  /* Customize button styles */
}
```

### Family Dashboard Theme
Edit `apps/family-web/tailwind.config.js`:
```javascript
theme: {
  extend: {
    colors: {
      // Add custom colors
    }
  }
}
```

Enjoy exploring the Family Care Platform! 🏠💙
