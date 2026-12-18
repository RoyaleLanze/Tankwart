import {
  MAX_PLACE_RESULTS,
  normalizePlaceText,
  preparePlaces,
  searchPlaces,
  type PlaceRow,
} from "./placeSearch";

const NRW = "Nordrhein-Westfalen";
const PLACES: PlaceRow[] = [
  ["44135", "Dortmund", NRW, "", 51.514, 7.465],
  ["44137", "Dortmund", NRW, "", 51.52, 7.471],
  ["67433", "Neustadt an der Weinstraße", "Rheinland-Pfalz", "", 49.35, 8.139],
  ["01844", "Neustadt in Sachsen", "Sachsen", "", 51.027, 14.211],
  ["23730", "Neustadt", "Schleswig-Holstein", "", 54.106, 10.814],
  ["91413", "Neustadt", "Bayern", "", 49.577, 10.606],
  ["34471", "Neustadt", "Hessen", "", 51.333, 8.933],
  ["80331", "München", "Bayern", "", 48.137, 11.575],
  ["66482", "Zweibrücken", "Rheinland-Pfalz", "", 49.247, 7.369],
  ["37073", "Göttingen", "Niedersachsen", "", 51.533, 9.935],
  ["60311", "Frankfurt am Main", "Hessen", "", 50.11, 8.682],
  ["15230", "Frankfurt (Oder)", "Brandenburg", "", 52.347, 14.55],
  ["06108", "Halle", "Sachsen-Anhalt", "", 51.482, 11.97],
  ["78112", "Sankt Georgen im Schwarzwald", "Baden-Württemberg", "", 48.12, 8.33],
  ["94227", "St. Oswald", "Bayern", "", 48.9, 13.4],
  ["70173", "Stuttgart", "Baden-Württemberg", "", 48.78, 9.18],
  ["59348", "Stadtlohn", "Nordrhein-Westfalen", "", 51.99, 7.01],
];

const char = String.fromCharCode;
const RIGHT_QUOTE = char(0x2019);
const CAPITAL_SHARP_S = char(0x1e9e);
const BOM = char(0xfeff);

const search = (rows: PlaceRow[], input: string) => searchPlaces(preparePlaces(rows), input);
const labels = (input: string, rows = PLACES) => search(rows, input).map((r) => r.label);

describe("normalizePlaceText", () => {
  it.each([
    ["Köln", "koeln"],
    ["ÄÖÜ", "aeoeue"],
    ["Straße", "strasse"],
    ["  Bad   Homburg ", "bad homburg"],
    ["Halle (Saale)", "halle saale"],
    ["St. Georgen", "sankt georgen"],
    ["St Georgen", "sankt georgen"],
    ["Bad St. Peter", "bad sankt peter"],
    ["St", "st"],
    ["Stuttgart", "stuttgart"],
    ["Saint-Étienne", "saint etienne"],
    ["Mu\u0308nchen", "muenchen"],
    ["Garmisch-Partenkirchen", "garmisch partenkirchen"],
    ["Bad Homburg v. d. Höhe", "bad homburg v d hoehe"],
    ["L'Aquila", "l aquila"],
    [`L${RIGHT_QUOTE}Aquila`, "l aquila"],
    ["STRASSE", "strasse"],
    [`STRA${CAPITAL_SHARP_S}E`, "strasse"],
    ["Bad\tHomburg", "bad homburg"],
    [`${BOM}Köln`, "koeln"],
  ])("%s -> %s", (input, expected) => {
    expect(normalizePlaceText(input)).toBe(expected);
  });
});

describe("searchPlaces: input", () => {
  it.each(["", "   ", "\t", "!!!"])("returns nothing for %j", (input) => {
    expect(search(PLACES, input)).toEqual([]);
  });

  it("returns nothing for an unknown place", () => {
    expect(search(PLACES, "Atlantis")).toEqual([]);
  });

  it("returns nothing for an empty list", () => {
    expect(search([], "Dortmund")).toEqual([]);
  });
});

describe("searchPlaces: punctuation and whitespace", () => {
  const rows: PlaceRow[] = [
    ["82467", "Garmisch-Partenkirchen", "Bayern", "", 47.5, 11.1],
    ["67098", "L'Aquila", "Rheinland-Pfalz", "", 1, 2],
    ["10115", "Bad Homburg v. d. Höhe", "Hessen", "", 3, 4],
    ["20000", "Straßburg", "Bayern", "", 5, 6],
  ];

  it.each(["Garmisch-Partenkirchen", "Garmisch Partenkirchen", "garmisch  -  partenkirchen"])(
    "finds a hyphenated name via %j",
    (input) => {
      expect(labels(input, rows)).toEqual(["Garmisch-Partenkirchen"]);
    },
  );

  it("finds the second part of a hyphenated name", () => {
    expect(labels("Partenkirchen", rows)).toEqual(["Garmisch-Partenkirchen"]);
  });

  it("ignores dots in the input and in the name", () => {
    expect(labels("Bad Homburg v d Hoehe", rows)).toEqual(["Bad Homburg v. d. Höhe"]);
    expect(labels("Bad Homburg v. d. Höhe", rows)).toEqual(["Bad Homburg v. d. Höhe"]);
  });

  it.each(["L'Aquila", `L${RIGHT_QUOTE}Aquila`, "L Aquila"])(
    "treats the apostrophe in %j like a space",
    (input) => {
      expect(labels(input, rows)).toEqual(["L'Aquila"]);
    },
  );

  it.each(["STRASSBURG", `STRA${CAPITAL_SHARP_S}BURG`, "straßburg"])(
    "treats %j like ss",
    (input) => {
      expect(labels(input, rows)).toEqual(["Straßburg"]);
    },
  );

  it("treats a tab like a space", () => {
    expect(labels("Bad\tHomburg", rows)).toEqual(["Bad Homburg v. d. Höhe"]);
  });

  it("ignores a byte order mark in front of the input", () => {
    expect(labels(`${BOM}Garmisch-Partenkirchen`, rows)).toEqual(["Garmisch-Partenkirchen"]);
    expect(labels(`${BOM}82467`, rows)).toEqual(["82467 Garmisch-Partenkirchen"]);
  });

  // Only the place name is searched: a Bundesland in the input narrows nothing (see #191).
  it("does not match a name together with its Bundesland, in either order", () => {
    expect(labels("München Bayern")).toEqual([]);
    expect(labels("Bayern München")).toEqual([]);
  });

  it("matches the words of a name in the given order only", () => {
    expect(labels("Frankfurt Main")).toEqual([]);
    expect(labels("Main Frankfurt")).toEqual([]);
    expect(labels("am main")).toEqual(["Frankfurt am Main"]);
  });
});

describe("searchPlaces: postcode", () => {
  it("matches five digits exactly, with leading zero", () => {
    expect(search(PLACES, "01844")).toEqual([
      { label: "01844 Neustadt in Sachsen", lat: 51.027, lng: 14.211 },
    ]);
  });

  it("ignores surrounding whitespace", () => {
    expect(labels(" 44137 ")).toEqual(["44137 Dortmund"]);
  });

  it("returns nothing for an unknown postcode", () => {
    expect(search(PLACES, "99999")).toEqual([]);
  });

  it.each(["441", "4413", "441377"])("does not match the partial or long number %s", (input) => {
    expect(search(PLACES, input)).toEqual([]);
  });

  it("sorts the places of a postcode by name", () => {
    const rows: PlaceRow[] = [
      ["12345", "Zeta", "Bayern", "", 1, 2],
      ["12345", "Alpha", "Bayern", "", 3, 4],
    ];
    expect(labels("12345", rows)).toEqual(["12345 Alpha", "12345 Zeta"]);
  });

  it("puts the place that starts with the name part before a later word", () => {
    const rows: PlaceRow[] = [
      ["12345", "Bad Neustadt", "Bayern", "", 1, 2],
      ["12345", "Neustadt", "Bayern", "", 3, 4],
    ];
    expect(labels("12345 neustadt", rows)).toEqual(["12345 Neustadt", "12345 Bad Neustadt"]);
  });

  it("lists every place that shares a postcode", () => {
    const rows: PlaceRow[] = [
      ["12345", "Alpha", "Bayern", "", 1, 2],
      ["12345", "Beta", "Bayern", "", 3, 4],
    ];
    expect(labels("12345", rows)).toEqual(["12345 Alpha", "12345 Beta"]);
  });
});

describe("searchPlaces: place name", () => {
  it("matches case-insensitively", () => {
    expect(labels("dORTmund")).toEqual(["Dortmund"]);
  });

  it.each(["muenchen", "München", "MÜNCHEN"])("finds München via %s", (input) => {
    expect(labels(input)).toEqual(["München"]);
  });

  it.each(["munchen", "Munchen", "zweibrucken", "gottingen"])(
    "accepts a bare vowel for an umlaut: %s",
    (input) => {
      expect(labels(input)).toHaveLength(1);
    },
  );

  it("does not turn a real ue into an umlaut", () => {
    const rows: PlaceRow[] = [["1", "Neuenhagen", "Brandenburg", "", 0, 0]];
    expect(labels("nuenhagen", rows)).toEqual([]);
    expect(labels("neuenhagen", rows)).toEqual(["Neuenhagen"]);
  });

  it.each(["Zweibruecken", "zweibrücken"])("finds Zweibrücken via %s", (input) => {
    expect(labels(input)).toEqual(["Zweibrücken"]);
  });

  it("treats ß like ss", () => {
    expect(labels("Neustadt an der Weinstrasse")).toEqual(["Neustadt an der Weinstraße"]);
  });

  it("matches the start of a name", () => {
    expect(labels("Dort")).toEqual(["Dortmund"]);
  });

  it("matches the start of a later word", () => {
    expect(labels("main")).toEqual(["Frankfurt am Main"]);
  });

  it("matches a multi-word query across words", () => {
    expect(labels("frankfurt am m")).toEqual(["Frankfurt am Main"]);
  });

  it("does not match in the middle of a word", () => {
    expect(search(PLACES, "mund")).toEqual([]);
  });

  it("merges three postcodes of one place and rounds the mean to 3 decimals", () => {
    const rows: PlaceRow[] = [
      ["1", "Alpha", "Bayern", "", 1, 1],
      ["2", "Alpha", "Bayern", "", 1, 1.001],
      ["3", "Alpha", "Bayern", "", 1.001, 1.001],
    ];
    expect(search(rows, "Alpha")).toEqual([{ label: "Alpha", lat: 1, lng: 1.001 }]);
  });

  it("merges the postcodes of one place and averages the coordinates", () => {
    expect(search(PLACES, "Dortmund")).toEqual([{ label: "Dortmund", lat: 51.517, lng: 7.468 }]);
  });
});

describe("searchPlaces: postcode and place together", () => {
  it.each(["44137 Dortmund", "Dortmund 44137", "dortmund   44137 "])(
    "treats the five digits in %j as postcode",
    (input) => {
      expect(search(PLACES, input)).toEqual([{ label: "44137 Dortmund", lat: 51.52, lng: 7.471 }]);
    },
  );

  it("narrows by the name part with the same matching as a name search", () => {
    expect(labels("44137 dort")).toEqual(["44137 Dortmund"]);
    expect(labels("80331 muenchen")).toEqual(["80331 München"]);
    expect(labels("80331 munchen")).toEqual(["80331 München"]);
  });

  it("returns nothing if the name does not fit the postcode", () => {
    expect(search(PLACES, "44137 München")).toEqual([]);
  });

  it("returns nothing for an unknown postcode with a name", () => {
    expect(search(PLACES, "Dortmund 99999")).toEqual([]);
  });

  it("does not treat a longer number inside the text as postcode", () => {
    expect(search(PLACES, "Dortmund 441377")).toEqual([]);
  });
});

describe("searchPlaces: Kreis", () => {
  const HAUSEN: PlaceRow[] = [
    ["63840", "Hausen", "Bayern", "Landkreis Miltenberg", 49.8, 9.2],
    ["63841", "Hausen", "Bayern", "Landkreis Miltenberg", 49.82, 9.22],
    ["93345", "Hausen", "Bayern", "Landkreis Kelheim", 48.8, 11.8],
    ["55608", "Hausen", "Rheinland-Pfalz", "", 49.7, 7.3],
  ];

  it("keeps the same name in different Kreise apart and shows the Kreis", () => {
    expect(search(HAUSEN, "Hausen")).toEqual([
      { label: "Hausen (Landkreis Kelheim)", lat: 48.8, lng: 11.8 },
      { label: "Hausen (Landkreis Miltenberg)", lat: 49.81, lng: 9.21 },
      { label: "Hausen, Rheinland-Pfalz", lat: 49.7, lng: 7.3 },
    ]);
  });

  it("shows only the Bundesland where that tells the places apart", () => {
    const rows = HAUSEN.filter(([, , state]) => state === "Bayern").slice(0, 1);
    expect(labels("Hausen", [...rows, HAUSEN[3]])).toEqual([
      "Hausen, Bayern",
      "Hausen, Rheinland-Pfalz",
    ]);
  });

  it("falls back to the Bundesland if the Kreis is missing", () => {
    const rows: PlaceRow[] = [
      ["1", "Hausen", "Bayern", "", 0, 0],
      ["2", "Hausen", "Bayern", "Landkreis A", 1, 1],
    ];
    expect(labels("Hausen", rows)).toEqual(["Hausen, Bayern", "Hausen (Landkreis A)"]);
  });

  it("shows no Kreis for a name that is unique", () => {
    expect(labels("Dortmund")).toEqual(["Dortmund"]);
  });
});

describe("searchPlaces: ambiguity and ordering", () => {
  it("lists same-named places with their Bundesland", () => {
    expect(labels("Neustadt").slice(0, 3)).toEqual([
      "Neustadt, Bayern",
      "Neustadt, Hessen",
      "Neustadt, Schleswig-Holstein",
    ]);
  });

  it("puts exact matches before prefix matches", () => {
    expect(labels("Neustadt")).toEqual([
      "Neustadt, Bayern",
      "Neustadt, Hessen",
      "Neustadt, Schleswig-Holstein",
      "Neustadt an der Weinstraße",
      "Neustadt in Sachsen",
    ]);
  });

  it("puts names starting with the query before later-word matches", () => {
    const rows: PlaceRow[] = [
      ["1", "Bad Neustadt", "Bayern", "", 0, 0],
      ["2", "Neustadt", "Hessen", "", 0, 0],
    ];
    expect(labels("neustadt", rows)).toEqual(["Neustadt", "Bad Neustadt"]);
  });

  it("sorts names of the same rank by letter, an umlaut counting as its base letter", () => {
    // Oelde < Ohrdruf < Öhringen < Olpe ("Ö" sorts like "O", so Öhringen comes before Olpe, unlike
    // by code point). Hermes gave the same order as Node for all 14,904 names (#191).
    const rows: PlaceRow[] = [
      ["74613", "Öhringen", "Baden-Württemberg", "", 49.2, 9.5],
      ["99885", "Ohrdruf", "Thüringen", "", 50.8, 10.7],
      ["59302", "Oelde", NRW, "", 51.8, 8.1],
      ["57462", "Olpe", NRW, "", 51.0, 7.8],
    ];
    expect(labels("o", rows)).toEqual(["Oelde", "Ohrdruf", "Öhringen", "Olpe"]);
  });

  it("keeps same-named places of different states apart", () => {
    const results = search(PLACES, "Neustadt").filter((r) => r.label.startsWith("Neustadt,"));
    expect(results.map((r) => r.lat)).toEqual([49.577, 51.333, 54.106]);
  });

  it("limits the number of results but keeps the best matches", () => {
    const rows: PlaceRow[] = [
      ...Array.from({ length: 6 }, (_, i): PlaceRow => [
        String(10000 + i),
        `Ort${i}`,
        "Bayern",
        "",
        i,
        i,
      ]),
      ["20000", "Ort", "Hessen", "", 9, 9],
    ];
    const results = labels("ort", rows);
    expect(results).toHaveLength(MAX_PLACE_RESULTS);
    expect(results[0]).toBe("Ort");
    expect(results).not.toContain("Ort5");
  });

  it("decides on the Bundesland label before cutting the list", () => {
    const rows: PlaceRow[] = [
      ["1", "Aaa", "S1", "", 0, 0],
      ["2", "Aaa", "S2", "", 0, 0],
      ["3", "Aab", "S1", "", 0, 0],
      ["4", "Aac", "S1", "", 0, 0],
      ["5", "Aad", "S1", "", 0, 0],
      ["6", "Aad", "S2", "", 0, 0],
    ];
    expect(labels("aa", rows)).toEqual(["Aaa, S1", "Aaa, S2", "Aab", "Aac", "Aad, S1"]);
  });

  it("limits postcode results too", () => {
    const rows: PlaceRow[] = Array.from({ length: 8 }, (_, i) => [
      "12345",
      `Ort${i}`,
      "Bayern",
      "",
      i,
      i,
    ]);
    expect(search(rows, "12345")).toHaveLength(MAX_PLACE_RESULTS);
  });
});

describe("searchPlaces: parenthetical", () => {
  it.each(["Halle (Saale)", "halle(saale)", "Halle (Saale", "Halle (Saale) "])(
    "finds Halle via %j",
    (input) => {
      expect(labels(input)).toEqual(["Halle"]);
    },
  );

  it("works together with a postcode", () => {
    expect(labels("06108 Halle (Saale)")).toEqual(["06108 Halle"]);
    expect(labels("Halle (Saale) 06108")).toEqual(["06108 Halle"]);
  });

  it("keeps a parenthetical that is part of the name", () => {
    expect(labels("Frankfurt (Oder)")).toEqual(["Frankfurt (Oder)"]);
    expect(labels("Frankfurt (Oder")).toEqual(["Frankfurt (Oder)"]);
    expect(labels("Frankfurt")[0]).toBe("Frankfurt (Oder)");
  });

  it("drops the parenthetical although a name only contains it further inside", () => {
    const rows: PlaceRow[] = [
      ["06103", "Finanzämter in Halle ( Saale)", "Sachsen-Anhalt", "", 1, 2],
      ["06108", "Halle", "Sachsen-Anhalt", "", 3, 4],
    ];
    expect(labels("Halle (Saale)", rows)[0]).toBe("Halle");
  });

  it("keeps a parenthetical in the name if the umlaut is typed without its dots", () => {
    const rows: PlaceRow[] = [
      ["25489", "Mühlberg (Elbe)", "Brandenburg", "", 1, 2],
      ["99999", "Mühlberg", "Thüringen", "", 3, 4],
    ];
    expect(labels("Muhlberg (Elbe)", rows)).toEqual(["Mühlberg (Elbe)"]);
  });

  it("works with a postcode and a wrong or lone parenthetical", () => {
    expect(labels("06108 Halle (Foo)")).toEqual(["06108 Halle"]);
    expect(labels("06108 (Saale)")).toEqual(["06108 Halle"]);
    expect(labels("06108 Berlin (Saale)")).toEqual([]);
  });

  it.each(["Mühlberg (Elbe)", "Muehlberg (Elbe)", "Muhlberg (Elbe)"])(
    "puts Mühlberg (Elbe) first for %j",
    (input) => {
      const rows: PlaceRow[] = [
        ["99999", "Mühlberg", "Thüringen", "", 3, 4],
        ["25489", "Mühlberg (Elbe)", "Brandenburg", "", 1, 2],
      ];
      expect(labels(input, rows)[0]).toBe("Mühlberg (Elbe)");
    },
  );

  it("finds the place for a label as it is shown, with its Kreis", () => {
    const rows: PlaceRow[] = [["63840", "Hausen", "Bayern", "Landkreis Miltenberg", 1, 2]];
    expect(labels("Hausen (Landkreis Miltenberg)", rows)).toEqual(["Hausen"]);
  });

  it("returns nothing for a parenthetical alone", () => {
    expect(labels("(Saale)")).toEqual([]);
    expect(labels("(")).toEqual([]);
    expect(labels("()")).toEqual([]);
  });

  it("returns nothing if the place is unknown even without the parenthetical", () => {
    expect(labels("Atlantis (Meer)")).toEqual([]);
  });
});

describe("searchPlaces: St. and Sankt", () => {
  it.each(["St. Georgen", "St Georgen", "st. georgen", "Sankt Georgen"])(
    "finds Sankt Georgen via %j",
    (input) => {
      expect(labels(input)).toEqual(["Sankt Georgen im Schwarzwald"]);
    },
  );

  it("finds a name that is written St. in the data via Sankt", () => {
    expect(labels("Sankt Oswald")).toEqual(["St. Oswald"]);
    expect(labels("St Oswald")).toEqual(["St. Oswald"]);
  });

  it("keeps St in front of a postcode a prefix", () => {
    expect(labels("St 70173")).toEqual(["70173 Stuttgart"]);
  });

  it("still finds places for St alone and for names starting with st", () => {
    expect(labels("St")).toEqual(["Stadtlohn", "Stuttgart"]);
    expect(labels("Stuttgart")).toEqual(["Stuttgart"]);
    expect(labels("Stadt")).toEqual(["Stadtlohn"]);
  });
});

describe("same name, far apart postcodes (#191)", () => {
  const MV = "Mecklenburg-Vorpommern";
  // 0.09 degrees of latitude are about 10 km
  const villages: PlaceRow[] = [
    ["19089", "Bülow", MV, "Landkreis Rostock", 53.5, 11.9],
    ["19090", "Bülow", MV, "Landkreis Rostock", 53.5, 11.95],
    ["18276", "Bülow", MV, "Landkreis Rostock", 53.9, 12.2],
  ];

  it("returns one hit per area with its own coordinates and the smallest postcode", () => {
    expect(search(villages, "Bülow")).toEqual([
      { label: "18276 Bülow", lat: 53.9, lng: 12.2 },
      { label: "19089 Bülow", lat: 53.5, lng: 11.925 },
    ]);
  });

  it("keeps the plain label if all postcodes are near", () => {
    expect(search(villages.slice(0, 2), "Bülow")).toEqual([
      { label: "Bülow", lat: 53.5, lng: 11.925 },
    ]);
  });

  it("keeps a city with a chain of postcodes as one hit", () => {
    const step = 0.06; // about 6.7 km: neighbours are near, the ends are 13 km apart
    const city: PlaceRow[] = [0, 1, 2].map((i) => [
      `1000${i}`,
      "Berlin",
      "Berlin",
      "",
      52 + i * step,
      13,
    ]);
    expect(labels("Berlin", city)).toEqual(["Berlin"]);
  });

  it("splits just beyond the limit and joins just inside it", () => {
    const pair = (dLat: number): PlaceRow[] => [
      ["10000", "Lang", MV, "", 53, 12],
      ["10001", "Lang", MV, "", 53 + dLat, 12],
    ];
    expect(labels("Lang", pair(0.0899))).toEqual(["Lang"]); // 9.99 km
    expect(labels("Lang", pair(0.0902))).toEqual(["10000 Lang", "10001 Lang"]); // 10.03 km
  });

  it("cuts at the maximum and labels the same whatever the cut", () => {
    const far = (i: number): PlaceRow => [`1${i}000`, "Bülow", MV, "K", 50 + i, 12];
    const rows = [0, 1, 2, 3, 4, 5].map(far);
    const result = labels("Bülow", rows);
    expect(result).toEqual([
      "10000 Bülow",
      "11000 Bülow",
      "12000 Bülow",
      "13000 Bülow",
      "14000 Bülow",
    ]);
    expect(result).toHaveLength(MAX_PLACE_RESULTS);
  });

  it("keeps the Bundesland label for a same-named place elsewhere", () => {
    const rows: PlaceRow[] = [...villages, ["91000", "Bülow", "Bayern", "", 49, 11]];
    expect(labels("Bülow", rows)).toEqual(["Bülow, Bayern", "18276 Bülow", "19089 Bülow"]);
  });

  it("gives the postcode search the same label and the row's own coordinates", () => {
    const [hit] = search(villages, "19089 Bülow");
    expect(hit).toEqual({ label: "19089 Bülow", lat: 53.5, lng: 11.9 });
    expect(labels("Bülow", villages)).toContain(hit.label);
  });

  it("splits the two real Stralendorf rows", () => {
    const rows: PlaceRow[] = [
      ["19073", "Stralendorf", MV, "", 53.575, 11.304],
      ["19372", "Stralendorf", MV, "", 53.474, 11.915],
    ];
    expect(search(rows, "Stralendorf")).toEqual([
      { label: "19073 Stralendorf", lat: 53.575, lng: 11.304 },
      { label: "19372 Stralendorf", lat: 53.474, lng: 11.915 },
    ]);
  });
});
