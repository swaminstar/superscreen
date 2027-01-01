// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMlb, parseEspn, ordinal, loadStandings } from '../lib/standings.js';
import { TEAMS } from '../lib/config.js';

test('config lists the teams with what each needs', () => {
  assert.ok(TEAMS.length > 0);
  for (const t of TEAMS) {
    assert.ok(t.id && t.name, 'every team needs an id and a name');
    if (t.sport === 'mlb') assert.ok(t.mlbId, `${t.name} needs an mlbId`);
    else assert.ok(t.espnId && t.leagues?.length, `${t.name} needs an espnId and a list of leagues`);
  }
});

test('ordinals', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 17, 21, 22].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '17th', '21st', '22nd']);
});

test('MLB: finds the team, its division and its record', () => {
  const data = { records: [
    { division: { id: 201 }, teamRecords: [{ team: { id: 147 }, divisionRank: '1', wins: 94, losses: 68 }, { team: { id: 111 }, divisionRank: '2', wins: 90, losses: 72 }] },
    { division: { id: 205 }, teamRecords: [{ team: { id: 112 }, divisionRank: '1', wins: 95, losses: 67 }, { team: { id: 158 }, divisionRank: '2', wins: 86, losses: 76 }] },
  ] };
  assert.deepEqual(parseMlb(data, 158), { division: 'NL Central', rank: 2, wins: 86, losses: 76 });
  assert.equal(parseMlb(data, 147).division, 'AL East');
  assert.equal(parseMlb(data, 999), null);
  assert.equal(parseMlb({}, 158), null);
});

const entry = (id, points, gd, extra = []) => ({ team: { id }, stats: [{ name: 'points', value: points }, { name: 'pointDifferential', value: gd }, { name: 'gamesPlayed', value: 14 }, ...extra] });

test('football: uses the rank stat when there is one', () => {
  const data = { children: [{ standings: { entries: [entry('a', 30, 10), entry('373', 12, -10, [{ name: 'rank', value: 17 }])] } }] };
  assert.deepEqual(parseEspn(data, 373), { rank: 17, points: 12, played: 14 });
});

test('football: works out the position when entries are out of order and carry no rank', () => {
  const data = { children: [{ standings: { entries: [entry('373', 12, -10), entry('a', 30, 10), entry('b', 12, -11), entry('c', 20, 0)] } }] };
  assert.equal(parseEspn(data, '373').rank, 3);
  assert.equal(parseEspn(data, 'zzz'), null);
});

test('when nothing can be read: no saved copy throws, a saved copy keeps its lines', async () => {
  const real = globalThis.fetch, log = console.error;
  globalThis.fetch = async () => { throw new Error('offline'); };
  console.error = () => {};
  try {
    await assert.rejects(loadStandings('2027-01-01'), /no standings/);
    const prev = { rows: [{ id: 'brewers', name: 'Brewers', sub: 'NL Central', rank: '2nd', stat: '86–76' }] };
    const out = await loadStandings('2027-01-01', prev);
    assert.equal(out.rows.find((r) => r.id === 'brewers').stat, '86–76');
    assert.ok(out.rows.filter((r) => r.missing).length === TEAMS.length - 1);
  } finally { globalThis.fetch = real; console.error = log; }
});
