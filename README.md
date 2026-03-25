# Gateway Control UI

**Full-featured SPA dashboard for AI gateway management with 17+ views.**

Built with React, TypeScript, Vite, and Tailwind CSS.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-06B6D4?logo=tailwindcss&logoColor=white)

## Features

### Gateway Management
- **Overview** — Real-time gateway status and metrics
- **Sessions** — Active session monitoring and management
- **Chat** — Direct interaction with AI agents
- **Config** — Gateway configuration editor
- **Cron** — Scheduled job management
- **Logs** — Live log streaming and filtering
- **Approvals** — Pending action approval queue
- **Nodes** — Connected device management
- **Skills** — Skill library browser

### Mission Control
- **Status Dashboard** — System health overview
- **Tasks** — Task tracking and management
- **Calendar** — Schedule visualization
- **CRM** — Contact and relationship management
- **Memory Browser** — AI memory inspection
- **Content Pipeline** — Content workflow management
- **Webhook Monitor** — Incoming webhook tracking
- **Office View** — Workspace overview

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

## Tech Stack

- **Framework:** React 18 with TypeScript
- **Build:** Vite
- **Styling:** Tailwind CSS
- **State:** React hooks + context
- **Routing:** React Router

## Project Structure

```
src/
├── components/     # Reusable UI components
│   ├── AuthGate.tsx
│   ├── Header.tsx
│   └── Sidebar.tsx
├── views/
│   ├── gateway/    # Gateway management views
│   └── mission/    # Mission control views
├── lib/            # Utilities and API clients
├── App.tsx
└── main.tsx
```

## Environment Variables

```env
VITE_GATEWAY_URL=http://localhost:3000
VITE_API_TOKEN=your-token-here
```

## Deployment

Deploy to Vercel, Netlify, or any static hosting:

```bash
npm run build
# Output in dist/
```

## License

MIT
