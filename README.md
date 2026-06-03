# Venix Recon

Open-source OSINT (Open Source Intelligence) desktop application for gathering and analyzing publicly available information.

![License](https://img.shields.io/badge/license-MIT-blue)
![Electron](https://img.shields.io/badge/electron-42-blue)
![TypeScript](https://img.shields.io/badge/typescript-5.9-blue)

## Features

- **IP Lookup** - Geolocation, ISP, and network info (ip-api.com + ipinfo.io)
- **Username Lookup** - Search for usernames across 10+ platforms
- **Address Lookup** - Geocoding via OpenStreetMap Nominatim
- **DNS Lookup** - A, AAAA, MX, TXT, NS, CNAME, SOA records
- **Email Lookup** - Breach checking (Have I Been Pwned) + email verification (Hunter.io)
- **Map Display** - Visual geolocation with Leaflet/OpenStreetMap
- **Favorites** - Save targets for quick re-scanning
- **History** - Browse previous scan results
- **Export** - Save results as JSON
- **Dark Mode** - Light/dark theme toggle

## Prerequisites

- Node.js >= 18
- npm >= 9

## Installation

```bash
git clone https://github.com/venix/venix-recon.git
cd venix-recon
npm install
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```

### Package for Distribution

```bash
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux
```

## API Keys (Optional)

Some features benefit from API keys:

- **ipinfo.io** - Enhanced IP geolocation data
- **Hunter.io** - Email verification

Keys are stored encrypted on your device via `electron-store`.

## Tech Stack

- **Electron 42** - Desktop framework
- **React 19** - UI framework
- **TypeScript 5.9** - Language
- **Tailwind CSS 4** - Styling
- **shadcn/ui** - Component library
- **TanStack Query** - Async state management
- **sql.js** - Local database
- **Leaflet** - Map rendering
- **Zod** - Runtime validation
- **electron-vite** - Build tooling

## License

MIT
