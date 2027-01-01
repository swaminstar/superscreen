// ─────────────────────────────────────────────────────────────────────────────
// Your household. This is the one file you should need to edit.
// Secrets (calendar feed URLs, the photo album link, API keys) never go here:
// they live in environment variables (see .env.example).
// ─────────────────────────────────────────────────────────────────────────────

// Shown on the night clock ("Goodnight, …") and in the browser tab.
export const HOUSEHOLD = 'the Bagwell family';

// Your time zone and home location (for the weather). Find lat/lon by right-clicking a spot in Google Maps.
export const TZ = 'America/Chicago';
// The household calendar site shown in the Calendar tab. Also allowed in vercel.json (frame-src) and by that site's own frame-ancestors.
export const CALENDAR_SITE = 'https://family-calendar-sepia-eight.vercel.app/';
export const HOME = { name: 'Madison', lat: 43.0731, lon: -89.4012 };
export const UNITS = 'fahrenheit'; // or 'celsius'

// One entry per person, plus a shared "family" lane. Each person gets a column on the Today screen.
// `rgb` is the same colour as `color`, written as three numbers (used for translucent tints).
// `ink` is the text colour that reads well on top of `color`.
// Set `kid: true` on a child who has no calendar of their own (see KID_RULES below).
export const PEOPLE = [
  { id: 'angela', name: 'Angela', color: '#E4007C', rgb: '228 0 124', ink: '#FFFFFF' },
  { id: 'stephen', name: 'Stephen', color: '#2D5BFF', rgb: '45 91 255', ink: '#FFFFFF' },
  { id: 'kid', name: 'Zeke', color: '#FFB000', rgb: '255 176 0', ink: '#111111', kid: true },
  { id: 'family', name: 'Family', color: '#111111', rgb: '17 17 17', ink: '#FFFFFF' },
];
export const FAMILY = 'family'; // the id of the shared lane above
export const KID = PEOPLE.find((p) => p.kid) || null;

// Calendar feeds. Each `env` names an environment variable holding a calendar's private iCal address
// (Google Calendar → Settings → pick the calendar → "Secret address in iCal format").
// `kind: 'work'` events are folded into a single 💼 row on Today so they don't crowd out home life.
// Feeds whose env var isn't set are simply skipped, so it's fine to leave extras here.
export const CALENDARS = [
  { id: 'angela-personal', person: 'angela', kind: 'personal', env: 'CAL_ANGELA_PERSONAL' },
  { id: 'angela-work', person: 'angela', kind: 'work', env: 'CAL_ANGELA_WORK' },
  { id: 'stephen-personal', person: 'stephen', kind: 'personal', env: 'CAL_STEPHEN_PERSONAL' },
  { id: 'stephen-work', person: 'stephen', kind: 'work', env: 'CAL_STEPHEN_WORK' },
];

// Kids rarely have their own calendar. A personal event moves to the kid's column when its title,
// location or notes match any of these. Add your kid's school, teams and classes.
export const KID_RULES = [
  ...(KID ? [new RegExp(`\\b${KID.name}\\b`, 'i')] : []),
  /\b(pre-?school|pre-?k|kindergarten|daycare|day care|no school|school resumes|minimum day|pajama day|field trip|assembly|parent[- ]teacher|teacher conference)\b/i,
  /\b(school|class|camp)[- ](drop[- ]?off|pick[- ]?up)\b|\b(drop[- ]?off|pick[- ]?up) (at |from )?(school|camp|class)\b/i,
  /\b(play ?date|swim (lesson|class)|soccer|gymnastics|tumbling|music class|dance class|story ?time|kids? class)\b/i,
  /\b(pediatrician|pediatric|well[- ]child|kid'?s dentist)\b/i,
  /\b(b-?day|birthday) party\b/i, // kids' parties (grown-ups' are just "birthday")
];
export const isKidEvent = (text) => !!KID && KID_RULES.some((re) => re.test(text));

// Shown under the date as "✈️ Beach trip in 12 days". Past ones drop off automatically.
export const COUNTDOWNS = [];

// One-tap chips when adding to the lists.
export const USUALS = ['Milk', 'Eggs', 'Bananas', 'Bread', 'Berries', 'Yogurt', 'Cheese', 'Apples', 'Coffee', 'Paper towels'];
export const CHORES = ['Laundry', 'Dishes', 'Take out trash', 'Water plants', 'Pay bills'];

// Teams whose standings show on Today. MLB clubs use their MLB team id; football clubs use their ESPN team id plus the
// English leagues to look in, in order (a club that moves up or down a division is found in whichever table it's in).
export const TEAMS = [
  { id: 'brewers', name: 'Brewers', sport: 'mlb', mlbId: 158 },
  { id: 'yankees', name: 'Yankees', sport: 'mlb', mlbId: 147 },
  { id: 'ipswich', name: 'Ipswich Town', sport: 'soccer', espnId: 373, leagues: ['eng.1', 'eng.2', 'eng.3'] },
];
