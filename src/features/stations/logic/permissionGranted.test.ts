import type { StationList } from "../types";
import type { LocationAccess } from "./locationAccess";
import { withGrantedPermission } from "./permissionGranted";
import type { LocationProblem, StationsView } from "./stationsView";

const problem = (kind: LocationProblem, canAskAgain = false): StationsView => ({
  kind: "locationProblem",
  problem: kind,
  canAskAgain,
});

const GRANTED: LocationAccess[] = ["precise", "approximate"];
const NOT_GRANTED: (LocationAccess | undefined)[] = ["denied", "undetermined", undefined];
const list: StationList = { stations: [], fetchedAt: new Date(0) };

describe("withGrantedPermission", () => {
  it.each(GRANTED)("turns a denied view into permissionGranted once %s", (access) => {
    expect(withGrantedPermission(problem("denied"), access)).toEqual({ kind: "permissionGranted" });
  });

  it("also covers a denied view that could still ask again", () => {
    expect(withGrantedPermission(problem("denied", true), "precise")).toEqual({
      kind: "permissionGranted",
    });
  });

  it.each(NOT_GRANTED)("keeps the denied view while the access is %s", (access) => {
    const view = problem("denied");
    expect(withGrantedPermission(view, access)).toBe(view);
  });

  it.each<LocationProblem>(["unavailable", "permissionError"])(
    "keeps %s, the permission does not solve it",
    (kind) => {
      for (const access of GRANTED) {
        const view = problem(kind, true);
        expect(withGrantedPermission(view, access)).toBe(view);
      }
    },
  );

  it.each<StationsView>([
    { kind: "idle" },
    { kind: "locating" },
    { kind: "loading" },
    { kind: "error", code: "network" },
    { kind: "empty", fetchedAt: new Date(0), refreshing: false, refreshFailed: false },
    { kind: "storedList", list, origin: { placeLabel: null, radiusKm: 5 }, refreshing: false },
    {
      kind: "list",
      list,
      highlight: null,
      fromPlace: false,
      refreshing: false,
      refreshFailed: false,
    },
  ])("keeps the $kind view", (view) => {
    expect(withGrantedPermission(view, "precise")).toBe(view);
  });
});
