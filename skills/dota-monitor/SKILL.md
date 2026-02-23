---
name: dota-monitor
description: Monitor Dota 2 matches for tracked players and send WhatsApp notifications with match results, KDA, and performance stats.
emoji: "🎮"
user-invocable: true
requires:
  bins:
    - node
  env:
    - DOTA_PLAYER_IDS
  config:
    - pollIntervalMinutes
    - whatsappNotifyNumber
---

# Dota 2 Match Monitor

Monitor Dota 2 players via the OpenDota API and send match result notifications through WhatsApp.

## When to Use

- When the user asks to check recent Dota 2 matches for tracked players
- When the user asks about a specific player's recent performance
- When the heartbeat triggers a periodic match check
- When the user says "check dota", "dota update", or "how did [player] do"

## How It Works

This skill tracks Dota 2 players by their Steam account IDs (configured via `DOTA_PLAYER_IDS` environment variable, comma-separated). It polls the OpenDota API for recent matches and reports new results.

### Tracked Data Per Match

- Win/Loss result
- Hero played (resolved to hero name)
- KDA (Kills / Deaths / Assists)
- Game duration
- Game mode
- GPM / XPM
- Hero damage and tower damage

### Commands

The user can invoke this skill with:

- `/dota-monitor` — Check for new matches right now
- "check dota" — Natural language trigger
- "how is [player] doing in dota?" — Check a specific player
- "dota stats" — Show recent performance summary

## Implementation

### Checking for New Matches

Run the match checker script:

```bash
node scripts/check-matches.js
```

This script:
1. Reads `DOTA_PLAYER_IDS` from environment (comma-separated Steam32 account IDs)
2. Optionally reads `OPENDOTA_API_KEY` for higher rate limits
3. Loads the last-seen match timestamps from `~/.openclaw/dota-monitor-state.json`
4. Calls `GET https://api.opendota.com/api/players/{id}/recentMatches` for each player
5. Filters to matches newer than the last-seen timestamp
6. Outputs formatted match results to stdout
7. Updates the state file with the newest match timestamps

### Formatting Match Results

Run the formatter for a specific match:

```bash
node scripts/format-match.js <match_json>
```

### Output Format

For each new match found, output a message like:

```
DOTA 2 MATCH RESULT

Player: PlayerName
Hero: Anti-Mage
Result: VICTORY
KDA: 12 / 3 / 8
Duration: 42:15
GPM: 652 | XPM: 714
Hero Damage: 24,531
Tower Damage: 8,432
Game Mode: All Pick
```

### Sending Notifications

After getting the formatted match results, send them via WhatsApp to the configured `whatsappNotifyNumber`. Use the channel messaging capability to deliver the notification.

### Error Handling

- If the OpenDota API returns a rate limit error (429), wait 60 seconds and retry once
- If a player ID is invalid, log a warning and continue with other players
- If no new matches are found, output "No new matches found for tracked players."

## Configuration

In `openclaw.json` under `skills.entries.dota-monitor`:

- `DOTA_PLAYER_IDS` (env) — Comma-separated Steam32 account IDs to monitor
- `OPENDOTA_API_KEY` (env, optional) — API key for higher rate limits (50k free calls/month without key)
- `pollIntervalMinutes` (config) — How often to check for new matches (default: 15)
- `whatsappNotifyNumber` (config) — WhatsApp number to send notifications to (with country code)
