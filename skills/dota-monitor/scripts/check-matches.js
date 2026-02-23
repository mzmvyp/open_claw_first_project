#!/usr/bin/env node

/**
 * Dota 2 Match Checker
 *
 * Polls the OpenDota API for recent matches of tracked players.
 * Compares against stored state to only report new matches.
 * Outputs formatted match results to stdout.
 */

const fs = require("fs");
const path = require("path");
const { formatMatch } = require("./format-match");

const STATE_FILE =
  process.env.DOTA_STATE_FILE ||
  path.join(
    process.env.HOME || "/root",
    ".openclaw",
    "dota-monitor-state.json"
  );

const OPENDOTA_BASE = "https://api.opendota.com/api";

const HERO_NAMES = {
  1: "Anti-Mage",
  2: "Axe",
  3: "Bane",
  4: "Bloodseeker",
  5: "Crystal Maiden",
  6: "Drow Ranger",
  7: "Earthshaker",
  8: "Juggernaut",
  9: "Mirana",
  10: "Morphling",
  11: "Shadow Fiend",
  12: "Phantom Lancer",
  13: "Puck",
  14: "Pudge",
  15: "Razor",
  16: "Sand King",
  17: "Storm Spirit",
  18: "Sven",
  19: "Tiny",
  20: "Vengeful Spirit",
  21: "Windranger",
  22: "Zeus",
  23: "Kunkka",
  25: "Lina",
  26: "Lion",
  27: "Shadow Shaman",
  28: "Slardar",
  29: "Tidehunter",
  30: "Witch Doctor",
  31: "Lich",
  32: "Riki",
  33: "Enigma",
  34: "Tinker",
  35: "Sniper",
  36: "Necrophos",
  37: "Warlock",
  38: "Beastmaster",
  39: "Queen of Pain",
  40: "Venomancer",
  41: "Faceless Void",
  42: "Wraith King",
  43: "Death Prophet",
  44: "Phantom Assassin",
  45: "Pugna",
  46: "Templar Assassin",
  47: "Viper",
  48: "Luna",
  49: "Dragon Knight",
  50: "Dazzle",
  51: "Clockwerk",
  52: "Leshrac",
  53: "Nature's Prophet",
  54: "Lifestealer",
  55: "Dark Seer",
  56: "Clinkz",
  57: "Omniknight",
  58: "Enchantress",
  59: "Huskar",
  60: "Night Stalker",
  61: "Broodmother",
  62: "Bounty Hunter",
  63: "Weaver",
  64: "Jakiro",
  65: "Batrider",
  66: "Chen",
  67: "Spectre",
  68: "Ancient Apparition",
  69: "Doom",
  70: "Ursa",
  71: "Spirit Breaker",
  72: "Gyrocopter",
  73: "Alchemist",
  74: "Invoker",
  75: "Silencer",
  76: "Outworld Destroyer",
  77: "Lycan",
  78: "Brewmaster",
  79: "Shadow Demon",
  80: "Lone Druid",
  81: "Chaos Knight",
  82: "Meepo",
  83: "Treant Protector",
  84: "Ogre Magi",
  85: "Undying",
  86: "Rubick",
  87: "Disruptor",
  88: "Nyx Assassin",
  89: "Naga Siren",
  90: "Keeper of the Light",
  91: "Io",
  92: "Visage",
  93: "Slark",
  94: "Medusa",
  95: "Troll Warlord",
  96: "Centaur Warrunner",
  97: "Magnus",
  98: "Timbersaw",
  99: "Bristleback",
  100: "Tusk",
  101: "Skywrath Mage",
  102: "Abaddon",
  103: "Elder Titan",
  104: "Legion Commander",
  105: "Techies",
  106: "Ember Spirit",
  107: "Earth Spirit",
  108: "Underlord",
  109: "Terrorblade",
  110: "Phoenix",
  111: "Oracle",
  112: "Winter Wyvern",
  113: "Arc Warden",
  114: "Monkey King",
  119: "Dark Willow",
  120: "Pangolier",
  121: "Grimstroke",
  123: "Hoodwink",
  126: "Void Spirit",
  128: "Snapfire",
  129: "Mars",
  131: "Ringmaster",
  135: "Dawnbreaker",
  136: "Marci",
  137: "Primal Beast",
  138: "Muerta",
  145: "Kez",
};

const GAME_MODES = {
  0: "Unknown",
  1: "All Pick",
  2: "Captain's Mode",
  3: "Random Draft",
  4: "Single Draft",
  5: "All Random",
  11: "Mid Only",
  12: "Least Played",
  14: "Compendium",
  15: "Custom",
  16: "Captain's Draft",
  18: "Ability Draft",
  22: "Ranked All Pick",
  23: "Turbo",
};

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
    }
  } catch {
    // Corrupted state file, start fresh
  }
  return { lastSeenMatchIds: {}, playerNames: {} };
}

function saveState(state) {
  const dir = path.dirname(STATE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

async function fetchJson(url) {
  const apiKey = process.env.OPENDOTA_API_KEY;
  const separator = url.includes("?") ? "&" : "?";
  const fullUrl = apiKey ? `${url}${separator}api_key=${apiKey}` : url;

  const response = await fetch(fullUrl);

  if (response.status === 429) {
    console.error("Rate limited by OpenDota API, waiting 60s...");
    await new Promise((resolve) => setTimeout(resolve, 60000));
    const retry = await fetch(fullUrl);
    if (!retry.ok) {
      throw new Error(`OpenDota API error: ${retry.status}`);
    }
    return retry.json();
  }

  if (!response.ok) {
    throw new Error(`OpenDota API error: ${response.status}`);
  }

  return response.json();
}

async function getPlayerProfile(accountId) {
  const data = await fetchJson(`${OPENDOTA_BASE}/players/${accountId}`);
  return data.profile?.personaname || `Player ${accountId}`;
}

async function getRecentMatches(accountId) {
  return fetchJson(`${OPENDOTA_BASE}/players/${accountId}/recentMatches`);
}

function isWin(match) {
  const isRadiant = match.player_slot < 128;
  return isRadiant ? match.radiant_win : !match.radiant_win;
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function getHeroName(heroId) {
  return HERO_NAMES[heroId] || `Hero #${heroId}`;
}

function getGameMode(modeId) {
  return GAME_MODES[modeId] || `Mode #${modeId}`;
}

async function checkPlayer(accountId, state) {
  const lastSeenIds = state.lastSeenMatchIds[accountId] || [];
  const newMatches = [];

  let playerName;
  try {
    playerName = await getPlayerProfile(accountId);
    state.playerNames[accountId] = playerName;
  } catch {
    playerName = state.playerNames[accountId] || `Player ${accountId}`;
    console.error(`Warning: Could not fetch profile for ${accountId}`);
  }

  let matches;
  try {
    matches = await getRecentMatches(accountId);
  } catch (err) {
    console.error(
      `Warning: Could not fetch matches for ${accountId}: ${err.message}`
    );
    return { playerName, matches: [] };
  }

  if (!Array.isArray(matches) || matches.length === 0) {
    return { playerName, matches: [] };
  }

  for (const match of matches) {
    if (lastSeenIds.includes(match.match_id)) {
      break; // Matches are ordered by recency; stop at first known match
    }
    newMatches.push(match);
  }

  // Update state with current match IDs (keep top 20)
  state.lastSeenMatchIds[accountId] = matches
    .slice(0, 20)
    .map((m) => m.match_id);

  return { playerName, matches: newMatches };
}

async function main() {
  const playerIdsRaw = process.env.DOTA_PLAYER_IDS;
  if (!playerIdsRaw) {
    console.error("Error: DOTA_PLAYER_IDS environment variable is not set.");
    console.error(
      "Set it to a comma-separated list of Steam32 account IDs to monitor."
    );
    process.exit(1);
  }

  const playerIds = playerIdsRaw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (playerIds.length === 0) {
    console.error("Error: No valid player IDs found in DOTA_PLAYER_IDS.");
    process.exit(1);
  }

  const state = loadState();
  const isFirstRun = Object.keys(state.lastSeenMatchIds).length === 0;
  const allResults = [];

  for (const accountId of playerIds) {
    const result = await checkPlayer(accountId, state);

    if (result.matches.length > 0) {
      if (isFirstRun) {
        // On first run, just report the most recent match as a sample
        allResults.push({
          playerName: result.playerName,
          matches: [result.matches[0]],
          isFirstRun: true,
        });
      } else {
        allResults.push({
          playerName: result.playerName,
          matches: result.matches,
          isFirstRun: false,
        });
      }
    }

    // Small delay between players to respect rate limits
    if (playerIds.indexOf(accountId) < playerIds.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  saveState(state);

  if (allResults.length === 0) {
    console.log("No new matches found for tracked players.");
    return;
  }

  for (const result of allResults) {
    if (result.isFirstRun) {
      console.log(`--- Initial setup for ${result.playerName} ---`);
      console.log("Most recent match:\n");
    }

    for (const match of result.matches) {
      console.log(
        formatMatch(match, result.playerName, {
          getHeroName,
          getGameMode,
          formatDuration,
          isWin,
        })
      );
      console.log(""); // blank line between matches
    }
  }
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(1);
});
