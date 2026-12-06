import { stationRouteUrl } from "./routeUrl";

const POINT = { lat: 48.7758, lng: 9.1829 };

describe("stationRouteUrl", () => {
  it("points a geo URI with the name as label at the coordinates", () => {
    expect(stationRouteUrl(POINT, "ARAL")).toBe("geo:0,0?q=48.7758,9.1829(ARAL)");
  });

  it("encodes spaces, umlauts and reserved characters of the name", () => {
    expect(stationRouteUrl(POINT, "Müller & Söhne Tankstelle")).toBe(
      "geo:0,0?q=48.7758,9.1829(M%C3%BCller%20%26%20S%C3%B6hne%20Tankstelle)",
    );
  });

  it("drops parentheses of the name, they would end the label early", () => {
    expect(stationRouteUrl(POINT, "Shell (Nord)")).toBe(
      "geo:0,0?q=48.7758,9.1829(Shell%20%20Nord)",
    );
  });

  it("keeps negative coordinates and a name that is empty after trimming", () => {
    expect(stationRouteUrl({ lat: -1.5, lng: -2.25 }, "  ")).toBe("geo:0,0?q=-1.5,-2.25()");
  });
});
