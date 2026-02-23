# Heartbeat Checklist

## Dota 2 Match Monitor

- [ ] Run `node skills/dota-monitor/scripts/check-matches.js` to check for new Dota 2 matches
- [ ] If new matches are found, send the results via WhatsApp to the configured notification number
- [ ] If a player has 3+ losses in a row, add a supportive note to the message
- [ ] If no new matches, respond with HEARTBEAT_OK
