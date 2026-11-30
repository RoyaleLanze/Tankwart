import type { LocationAccess } from "./locationAccess";
import { isPermissionGrantedAfterDenial } from "./permissionGranted";
import type { LocationProblem, StationsView } from "./stationsView";

const problem = (kind: LocationProblem, canAskAgain = false): StationsView => ({
  kind: "locationProblem",
  problem: kind,
  canAskAgain,
});

describe("isPermissionGrantedAfterDenial", () => {
  it.each<LocationAccess>(["precise", "approximate"])("is true for a denied view once %s", (a) => {
    expect(isPermissionGrantedAfterDenial(problem("denied"), a)).toBe(true);
  });

  it.each<LocationAccess | undefined>(["denied", "undetermined", undefined])(
    "is false while the access is %s",
    (a) => {
      expect(isPermissionGrantedAfterDenial(problem("denied"), a)).toBe(false);
    },
  );

  it("ignores problems the permission does not solve", () => {
    expect(isPermissionGrantedAfterDenial(problem("unavailable", true), "precise")).toBe(false);
    expect(isPermissionGrantedAfterDenial(problem("permissionError", true), "precise")).toBe(false);
  });

  it("ignores other views", () => {
    expect(isPermissionGrantedAfterDenial({ kind: "idle" }, "precise")).toBe(false);
    expect(isPermissionGrantedAfterDenial({ kind: "locating" }, "precise")).toBe(false);
  });
});
