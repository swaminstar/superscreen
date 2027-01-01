// Standings for the teams in config.js (TEAMS).
// MLB clubs come from the MLB Stats API and football clubs from ESPN's public table feed. Neither needs a key,
// but neither is a promised interface either, so every lookup is defensive and one failing team never hides the others.
import { TEAMS } from './config.js';

const DIVISIONS = { 200: 'AL West', 201: 'AL East', 202: 'AL Central', 203: 'NL West', 204: 'NL East', 205: 'NL Central' };
const LEAGUES = { 'eng.1': 'Premier League', 'eng.2': 'Championship', 'eng.3': 'League One' };

export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// One team's line in the MLB standings response, or null if it isn't there.
export function parseMlb(data, teamId) {
  for (const rec of data?.records || []) {
    const row = (rec.teamRecords || []).find((t) => t.team?.id === teamId);
    if (!row) continue;
    const short = String(rec.division?.name || '').replace('American League', 'AL').replace('National League', 'NL');
    return {
      division: DIVISIONS[rec.division?.id] || short,
      rank: Number(row.divisionRank) || null,
      wins: Number(row.wins) || 0,
      losses: Number(row.losses) || 0,
    };
  }
  return null;
}

// One team's line in an ESPN table (league standings), or null if the team isn't in it.
export function parseEspn(data, teamId) {
  for (const group of data?.children || []) {
    const entries = group?.standings?.entries || [];
    const num = (e, ...names) => {
      for (const n of names) {
        const s = (e.stats || []).find((x) => x.name === n || x.abbreviation === n);
        if (s && s.value != null && !Number.isNaN(Number(s.value))) return Number(s.value);
      }
      return null;
    };
    const mine = entries.find((e) => String(e.team?.id) === String(teamId));
    if (!mine) continue;
    // Entries aren't guaranteed to be in table order: use the rank stat, else sort by points then goal difference.
    let rank = num(mine, 'rank');
    if (!rank) {
      const sorted = [...entries].sort((a, b) => (num(b, 'points', 'P') ?? 0) - (num(a, 'points', 'P') ?? 0) || (num(b, 'pointDifferential', 'GD') ?? 0) - (num(a, 'pointDifferential', 'GD') ?? 0));
      rank = sorted.indexOf(mine) + 1;
    }
    return { rank, points: num(mine, 'points', 'P'), played: num(mine, 'gamesPlayed', 'GP') };
  }
  return null;
}

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'superscreen' } });
  if (!res.ok) throw new Error(`${url.split('?')[0]} answered ${res.status}`);
  return res.json();
}

// In the off-season the new year's table is all zeros, so fall back to last season's final table.
async function mlbRow(team, today) {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  for (const season of [year, year - 1]) {
    const data = await getJson(`https://statsapi.mlb.com/api/v1/standings?leagueId=103,104&season=${season}&standingsTypes=regularSeason`);
    const r = parseMlb(data, team.mlbId);
    if (r && r.wins + r.losses > 0 && r.rank) {
      // The regular season ends in late September, so from October on the table is final.
      return { id: team.id, name: team.name, sub: r.division, rank: ordinal(r.rank), stat: `${r.wins}–${r.losses}`, final: season < year || month >= 10, season };
    }
  }
  throw new Error(`${team.name} not found in MLB standings`);
}

async function soccerRow(team) {
  let failed = null;
  for (const slug of team.leagues) {
    try {
      const data = await getJson(`https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`);
      const r = parseEspn(data, team.espnId);
      if (r && r.rank) return { id: team.id, name: team.name, sub: LEAGUES[slug] || slug, rank: ordinal(r.rank), stat: r.points == null ? '' : `${r.points} pts` };
    } catch (err) { failed = err; }
  }
  throw failed || new Error(`${team.name} not found in any league table`);
}

// `prev` is the last saved copy: a team that can't be read this time keeps its last known line.
export async function loadStandings(today, prev) {
  const results = await Promise.allSettled(TEAMS.map((t) => (t.sport === 'mlb' ? mlbRow(t, today) : soccerRow(t))));
  const rows = results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value;
    console.error(`standings ${TEAMS[i].name}:`, r.reason?.message);
    return prev?.rows?.find((p) => p.id === TEAMS[i].id && !p.missing) || { id: TEAMS[i].id, name: TEAMS[i].name, missing: true };
  });
  if (rows.every((r) => r.missing)) throw new Error('no standings available');
  return { rows };
}
