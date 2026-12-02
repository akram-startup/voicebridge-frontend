# VoiceBridge Frontend

React 19 + TypeScript + Vite frontend for VoiceBridge - an enterprise zero-code API ingestion platform.

## Tech Stack
- React 19
- TypeScript 5+
- Vite 5
- TailwindCSS 4
- Motion (Framer Motion)
- Lucide React icons

## Development

### Prerequisites
- Node.js 20+
- npm 10+

### Setup
`ash
npm install
cp .env.example .env
npm run dev
`

### Build
`ash
npm run build
`

### Lint
`ash
npm run lint
`

## Docker
`ash
# Development
docker build -f Dockerfile.dev -t voicebridge-frontend .

# Production
docker build -t voicebridge-frontend .
`

## Environment Variables
See .env.example for all available options.

## Project Structure
`
src/
â”œâ”€â”€ components/     # React components
â”œâ”€â”€ App.tsx         # Main app component
â”œâ”€â”€ main.tsx        # Entry point
â””â”€â”€ styles.css      # Global styles
`

## Related Repositories
- [voicebridge-backend](https://github.com/akram-startup/voicebridge-backend)
- [voicebridge-shared](https://github.com/akram-startup/voicebridge-shared)
