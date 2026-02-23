# WhatsApp Dota 2 Match Monitor

An [OpenClaw](https://openclaw.ai) skill that monitors Dota 2 match results for tracked players using the [OpenDota API](https://docs.opendota.com/) and sends notifications via WhatsApp.

## Features

- Tracks multiple Dota 2 players by Steam account ID
- Polls OpenDota API for recent match results
- Sends formatted WhatsApp notifications with:
  - Win/Loss result
  - Hero played
  - KDA (Kills / Deaths / Assists)
  - Match duration, GPM, XPM
  - Hero and tower damage
  - Direct link to match on OpenDota
- Heartbeat-based monitoring (checks every 30 minutes)
- Cron job support for custom schedules
- State persistence (only reports new matches)

## Prerequisites

- [OpenClaw](https://github.com/openclaw/openclaw) installed (`npm install -g openclaw@latest`)
- Node.js >= 22
- WhatsApp account linked to OpenClaw
- Steam32 account IDs of players to monitor

## Setup

### 1. Install OpenClaw

```bash
npm install -g openclaw@latest
openclaw onboard --install-daemon
```

### 2. Link WhatsApp

```bash
openclaw channels login
```

Scan the QR code with WhatsApp (Settings > Linked Devices > Link a Device).

### 3. Find Your Steam32 Account ID

Your Steam32 ID is visible on [OpenDota](https://www.opendota.com/) in the URL when viewing your profile:
`https://www.opendota.com/players/YOUR_STEAM32_ID`

Or convert from Steam64 ID: `Steam32 = Steam64 - 76561197960265728`

### 4. Configure

Edit `openclaw.json` and update:

```json
{
  "channels": {
    "whatsapp": {
      "allowFrom": ["+your-phone-number"]
    }
  },
  "skills": {
    "entries": {
      "dota-monitor": {
        "env": {
          "DOTA_PLAYER_IDS": "123456789,987654321",
          "OPENDOTA_API_KEY": "your-optional-api-key"
        },
        "config": {
          "pollIntervalMinutes": 15,
          "whatsappNotifyNumber": "+your-phone-number"
        }
      }
    }
  }
}
```

- `DOTA_PLAYER_IDS` — Comma-separated Steam32 account IDs
- `OPENDOTA_API_KEY` — Optional, for higher rate limits (get one at [opendota.com/api-keys](https://www.opendota.com/api-keys))
- `whatsappNotifyNumber` — Your WhatsApp number with country code

### 5. Start OpenClaw

```bash
openclaw gateway start
```

The heartbeat will automatically check for new matches every 30 minutes.

## Manual Check

You can trigger a match check anytime via WhatsApp:

- Send "check dota" or "dota update"
- Or use the slash command: `/dota-monitor`

## Scheduled Monitoring (Cron)

For more control over timing, set up a cron job:

```bash
# Check every 15 minutes, send results via WhatsApp
openclaw cron add \
  --every "15 minutes" \
  --session isolated \
  --deliver --channel whatsapp --to "+your-phone-number" \
  "Run the dota-monitor skill to check for new matches and report results"
```

```bash
# Daily morning summary at 9 AM
openclaw cron add \
  --cron "0 9 * * *" \
  --tz "America/Sao_Paulo" \
  --session isolated \
  --deliver --channel whatsapp --to "+your-phone-number" \
  "Run dota-monitor and give a summary of all matches from the last 24 hours"
```

## Project Structure

```
.
├── openclaw.json                    # OpenClaw configuration
├── HEARTBEAT.md                     # Heartbeat checklist for periodic monitoring
├── README.md                        # This file
└── skills/
    └── dota-monitor/
        ├── SKILL.md                 # Skill definition and instructions
        ├── package.json             # Node.js package metadata
        └── scripts/
            ├── check-matches.js     # Main match-checking script
            └── format-match.js      # Match result formatter
```

## OpenDota API

This project uses the free [OpenDota API](https://docs.opendota.com/):

- Rate limit: 60 requests/minute, 50,000/month (without API key)
- No authentication required for basic usage
- API key recommended for production use

## License

MIT
