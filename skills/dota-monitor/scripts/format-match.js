/**
 * Format a Dota 2 match result into a readable notification message.
 */

function formatNumber(num) {
  if (num == null) return "N/A";
  return num.toLocaleString("en-US");
}

function formatMatch(match, playerName, helpers) {
  const { getHeroName, getGameMode, formatDuration, isWin } = helpers;

  const won = isWin(match);
  const hero = getHeroName(match.hero_id);
  const result = won ? "VICTORY" : "DEFEAT";
  const duration = formatDuration(match.duration);
  const mode = getGameMode(match.game_mode);
  const kda = `${match.kills} / ${match.deaths} / ${match.assists}`;
  const gpm = match.gold_per_min || "N/A";
  const xpm = match.xp_per_min || "N/A";
  const heroDmg = formatNumber(match.hero_damage);
  const towerDmg = formatNumber(match.tower_damage);

  const lines = [
    `DOTA 2 MATCH RESULT`,
    ``,
    `Player: ${playerName}`,
    `Hero: ${hero}`,
    `Result: ${result}`,
    `KDA: ${kda}`,
    `Duration: ${duration}`,
    `GPM: ${gpm} | XPM: ${xpm}`,
    `Hero Damage: ${heroDmg}`,
    `Tower Damage: ${towerDmg}`,
    `Game Mode: ${mode}`,
    ``,
    `Match ID: ${match.match_id}`,
    `https://www.opendota.com/matches/${match.match_id}`,
  ];

  return lines.join("\n");
}

module.exports = { formatMatch };
