import { MAX_RECENT_STATIONS, recentStations, type StationRefueling } from "./recentStations";

let counter = 0;
function refueling(
  stationName: string,
  overrides: Partial<StationRefueling> = {},
): StationRefueling {
  counter += 1;
  return {
    id: `id-${String(counter).padStart(3, "0")}`,
    refueledOn: "2026-11-10",
    odometerKm: 10_000 + counter,
    volumeMl: 40_000,
    isFullTank: true,
    previousMissed: false,
    stationId: null,
    stationName,
    stationAddress: null,
    ...overrides,
  };
}

const names = (list: ReturnType<typeof recentStations>) => list.map((s) => s.stationName);

describe("recentStations", () => {
  it("returns nothing without refuelings", () => {
    expect(recentStations([], "")).toEqual([]);
  });

  it("returns the stations newest first, whatever the input order", () => {
    const old = refueling("Alt", { refueledOn: "2026-09-01" });
    const latest = refueling("Neu", { refueledOn: "2026-11-20" });
    const middle = refueling("Mitte", { refueledOn: "2026-10-05" });
    expect(names(recentStations([middle, old, latest], ""))).toEqual(["Neu", "Mitte", "Alt"]);
  });

  it("lists a station once and takes id and address from its newest refueling", () => {
    const old = refueling("Aral", {
      refueledOn: "2026-09-01",
      stationId: "old",
      stationAddress: "Alt 1",
    });
    const latest = refueling("Aral", {
      refueledOn: "2026-11-01",
      stationId: "new",
      stationAddress: "Neu 2",
    });
    expect(recentStations([old, latest], "")).toEqual([
      { stationId: "new", stationName: "Aral", stationAddress: "Neu 2" },
    ]);
  });

  it("treats case and whitespace variants as the same station", () => {
    const list = [
      refueling("  aral  tankstelle ", { refueledOn: "2026-09-01" }),
      refueling("Aral Tankstelle", { refueledOn: "2026-10-01" }),
    ];
    expect(names(recentStations(list, ""))).toEqual(["Aral Tankstelle"]);
  });

  it("trims the name it returns and turns a missing address into an empty text", () => {
    expect(recentStations([refueling("  Shell ")], "")).toEqual([
      { stationId: null, stationName: "Shell", stationAddress: "" },
    ]);
  });

  it("skips empty and blank names", () => {
    const list = [refueling(""), refueling("   "), refueling("Jet")];
    expect(names(recentStations(list, ""))).toEqual(["Jet"]);
  });

  it("returns fewer than the maximum if there are fewer stations", () => {
    expect(recentStations([refueling("Jet"), refueling("Jet")], "")).toHaveLength(1);
  });

  it("returns at most the maximum, the newest ones", () => {
    const list = ["A", "B", "C", "D", "E"].map((name, i) =>
      refueling(name, { refueledOn: `2026-11-0${i + 1}` }),
    );
    const result = recentStations(list, "");
    expect(result).toHaveLength(MAX_RECENT_STATIONS);
    expect(names(result)).toEqual(["E", "D", "C"]);
  });

  it("leaves out the current station (case and whitespace insensitive) and fills up with the next", () => {
    const list = ["A", "B", "C", "D"].map((name, i) =>
      refueling(name, { refueledOn: `2026-11-0${i + 1}` }),
    );
    expect(names(recentStations(list, " d "))).toEqual(["C", "B", "A"]);
  });

  it("orders refuelings of the same day by odometer", () => {
    const old = refueling("Alt", { refueledOn: "2026-11-10", odometerKm: 10_000 });
    const latest = refueling("Neu", { refueledOn: "2026-11-10", odometerKm: 10_500 });
    expect(names(recentStations([latest, old], ""))).toEqual(["Neu", "Alt"]);
  });

  it("counts distinct stations for the limit, not refuelings", () => {
    const list = ["A", "A", "B", "A", "C", "D"].map((name, i) =>
      refueling(name, { refueledOn: `2026-11-0${6 - i}` }),
    );
    expect(names(recentStations(list, ""))).toEqual(["A", "B", "C"]);
  });

  it("lets the newest refueling win, also if it has no address", () => {
    const old = refueling("Aral", {
      refueledOn: "2026-09-01",
      stationId: "old",
      stationAddress: "Alt 1",
    });
    const latest = refueling("Aral", { refueledOn: "2026-11-01" });
    expect(recentStations([old, latest], "")).toEqual([
      { stationId: null, stationName: "Aral", stationAddress: "" },
    ]);
  });

  it("treats a blank current value as no station", () => {
    expect(names(recentStations([refueling("Jet")], "   "))).toEqual(["Jet"]);
  });

  it("counts partial fills too", () => {
    expect(names(recentStations([refueling("Jet", { isFullTank: false })], ""))).toEqual(["Jet"]);
  });
});
