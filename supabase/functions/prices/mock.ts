// Fixed sample stations for development, seeds and E2E tests (ADR 0005). No API key needed.
// List positions are relative to the request, so distances are the same anywhere in Germany
// (positions outside Germany are rejected before the mock, see GERMANY_BOUNDS).
const KM_PER_DEGREE_LATITUDE = 111;
// A detail request has no position; detail coordinates are placed north of Stuttgart centre.
const MOCK_DETAIL_ORIGIN = { lat: 48.7758, lng: 9.1829 };

export const AUTOHOF_ID = "00000000-0000-4000-8000-000000000003";
export const WEST_ID = "00000000-0000-4000-8000-000000000004";

const MOCK_STATIONS = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Mock Tankstelle Nord",
    brand: "ARAL",
    street: "Hauptstraße",
    houseNumber: "1",
    postCode: 70173,
    place: "Stuttgart",
    dist: 0.8,
    e5: 1.789,
    e10: 1.729,
    diesel: 1.659,
    isOpen: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Mock Tankstelle Süd",
    brand: "JET",
    street: "Bahnhofstraße",
    houseNumber: "12",
    postCode: 70173,
    place: "Stuttgart",
    dist: 1.9,
    e5: 1.749,
    e10: 1.689,
    diesel: 1.619,
    isOpen: true,
  },
  // Cheapest but closed, so the app must not highlight it (M10).
  {
    id: AUTOHOF_ID,
    name: "Mock Autohof",
    brand: "ESSO",
    street: "Industriestraße",
    houseNumber: "40",
    postCode: 70174,
    place: "Stuttgart",
    dist: 4.2,
    e5: 1.699,
    e10: 1.639,
    diesel: 1.569,
    isOpen: false,
  },
  // Outside the default radius (5 km), so the E2E flows still see three stations. Its detail
  // has no opening times at all and the prices are higher than Süd, which stays the cheapest.
  {
    id: WEST_ID,
    name: "Mock Tankstelle West",
    brand: "SHELL",
    street: "Gartenstraße",
    houseNumber: "7",
    postCode: 70176,
    place: "Stuttgart",
    dist: 7.5,
    e5: 1.829,
    e10: 1.769,
    diesel: 1.699,
    isOpen: true,
  },
];

// Nord, the closed Autohof and West show other opening-times cases in the detail (around the
// clock, several ranges per day, none known). Süd keeps the usual times because the E2E flow
// opens it. They are not part of the list response.
const USUAL_TIMES = [
  { text: "Mo-Fr", start: "06:00:00", end: "22:00:00" },
  { text: "Sa, So", start: "08:00:00", end: "20:00:00" },
];
const MOCK_OPENING_HOURS: Record<
  string,
  { openingTimes: { text: string; start: string; end: string }[]; wholeDay: boolean }
> = {
  "00000000-0000-4000-8000-000000000001": { openingTimes: [], wholeDay: true },
  "00000000-0000-4000-8000-000000000002": { openingTimes: USUAL_TIMES, wholeDay: false },
  [AUTOHOF_ID]: {
    openingTimes: [
      { text: "Mo-Fr", start: "06:00:00", end: "12:00:00" },
      { text: "Mo-Fr", start: "13:00:00", end: "22:00:00" },
      { text: "Sa, So", start: "08:00:00", end: "20:00:00" },
    ],
    wholeDay: false,
  },
  [WEST_ID]: { openingTimes: [], wholeDay: false },
};

// Special opening times as Tankerkoenig detail.php sends them in `overrides`:
// "DD.MM.YYYY, HH:MM:SS - DD.MM.YYYY, HH:MM:SS: <text>", in German local time.
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const GERMAN_TIME_ZONE = "Europe/Berlin";
const OVERRIDE_RUNNING_FROM_DAYS_AGO = 1;
const OVERRIDE_RUNNING_UNTIL_DAYS_AHEAD = 1;
const OVERRIDE_UPCOMING_IN_DAYS = 3;
const OVERRIDE_UPCOMING_HOURS = 6;

const germanTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: GERMAN_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function formatGermanTime(date: Date): string {
  const p = Object.fromEntries(germanTime.formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.day}.${p.month}.${p.year}, ${p.hour}:${p.minute}:${p.second}`;
}

function formatOverride(from: Date, to: Date, text: string): string {
  return `${formatGermanTime(from)} - ${formatGermanTime(to)}: ${text}`;
}

// Relative to the request time so the mock never goes stale: one entry applies right now
// (explains the closed Autohof), one starts in a few days.
function autohofOverrides(now: Date): string[] {
  const t = now.getTime();
  const upcomingFrom = new Date(t + OVERRIDE_UPCOMING_IN_DAYS * MS_PER_DAY);
  return [
    formatOverride(
      new Date(t - OVERRIDE_RUNNING_FROM_DAYS_AGO * MS_PER_DAY),
      new Date(t + OVERRIDE_RUNNING_UNTIL_DAYS_AHEAD * MS_PER_DAY),
      "geschlossen",
    ),
    formatOverride(
      upcomingFrom,
      new Date(upcomingFrom.getTime() + OVERRIDE_UPCOMING_HOURS * MS_PER_HOUR),
      "Sonderöffnungszeit, nur Kasse geöffnet",
    ),
  ];
}

export function mockList(lat: number, lng: number, radiusKm: number) {
  const stations = MOCK_STATIONS.filter((s) => s.dist <= radiusKm).map((s) => ({
    ...s,
    lat: lat + s.dist / KM_PER_DEGREE_LATITUDE,
    lng,
  }));
  return { stations };
}

export function mockDetail(stationId: string, now: Date) {
  const station = MOCK_STATIONS.find((s) => s.id === stationId);
  if (!station) return null;
  const { dist: _dist, ...rest } = station;
  return {
    station: {
      ...rest,
      lat: MOCK_DETAIL_ORIGIN.lat + station.dist / KM_PER_DEGREE_LATITUDE,
      lng: MOCK_DETAIL_ORIGIN.lng,
      ...MOCK_OPENING_HOURS[station.id],
      overrides: station.id === AUTOHOF_ID ? autohofOverrides(now) : [],
    },
  };
}
