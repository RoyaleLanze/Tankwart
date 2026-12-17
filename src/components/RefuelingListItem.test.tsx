import { fireEvent, screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { ListedRefueling, Refueling } from "@/features/refuelings/types";
import { LARGE_FONT_SCALE } from "@/lib/fontScale";
import { renderWithProviders } from "@/test/renderWithProviders";

import { RefuelingListItem } from "./RefuelingListItem";

const REFUELING: Refueling = {
  id: "r1",
  vehicleId: "v1",
  createdAt: "2026-11-18T10:00:00Z",
  receiptPath: null,
  refueledOn: "2026-11-18",
  volumeMl: 42500,
  pricePerLiterTenthCents: 1749,
  totalCents: 7433,
  odometerKm: 84230,
  stationName: "Aral Musterstadt",
  stationId: null,
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};

const INTERVAL: RefuelingConsumption = {
  kind: "interval",
  mlPer100Km: 6400,
  volumeMl: 42500,
  distanceKm: 664,
};

type RowProps = {
  refueling?: ListedRefueling;
  consumption?: RefuelingConsumption;
  insight?: ConsumptionInsight;
  isBargain?: boolean;
  isLast?: boolean;
  onPress?: () => void;
};

async function renderRow({
  refueling = REFUELING,
  consumption,
  insight,
  isBargain = false,
  isLast = false,
  onPress,
}: RowProps = {}) {
  await renderWithProviders(
    <RefuelingListItem
      refueling={refueling}
      consumption={consumption}
      insight={insight}
      isBargain={isBargain}
      isLast={isLast}
      onPress={onPress ?? jest.fn()}
    />,
  );
}

const TODAY = new Date(2026, 11, 3);
const REAL_TIMERS = [
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "setImmediate",
  "clearImmediate",
  "nextTick",
  "queueMicrotask",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "performance",
] as const;

const DEFAULT_WINDOW = Dimensions.get("window");

/** Jest's default font scale is 2, so layout tests set the scale they need. */
function setFontScale(fontScale: number) {
  Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale } });
}

describe("RefuelingListItem", () => {
  beforeEach(() => {
    setFontScale(1);
    // Only the date is faked: the year decides whether the spoken date names it.
    jest.useFakeTimers({ now: TODAY, doNotFake: [...REAL_TIMERS] });
  });
  afterEach(() => {
    jest.useRealTimers();
    Dimensions.set({ window: DEFAULT_WINDOW });
  });

  it("shows station, details and total", async () => {
    await renderRow();

    expect(screen.getByText("Aral Musterstadt")).toBeTruthy();
    expect(screen.getByText(/42,5.*L/)).toBeTruthy();
    expect(screen.getByText(/74,33.*€/)).toBeTruthy();
  });

  it("opens the entry on press", async () => {
    const onPress = jest.fn();
    await renderRow({ onPress });

    fireEvent.press(screen.getByRole("button", { name: /Aral Musterstadt/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows the consumption as text in the details line", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "better", isBest: false, averageMlPer100Km: 7000 },
    });

    expect(screen.getByText(/6,4.*100.*km/)).toBeTruthy();
  });

  it("shows no consumption text on a partial refueling and speaks it", async () => {
    await renderRow({ consumption: { kind: "partial" } });

    expect(screen.queryByText(/100.*km/)).toBeNull();
    expect(screen.queryByText("Teilbetankung")).toBeNull();
    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toContain("Teilbetankung");
  });

  it("shows the interval that is not counted as text", async () => {
    await renderRow({ consumption: { kind: "notCounted" } });

    expect(screen.getByText("nicht gewertet")).toBeTruthy();
  });

  it("shows the bargain word next to the station and trend and best value as icons", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "better", isBest: true, averageMlPer100Km: 7000 },
      isBargain: true,
    });

    expect(screen.getByText(/Schnäppchen/)).toBeTruthy();
    expect(screen.getByText(/Aral Musterstadt/)).toBeTruthy();
    expect(screen.queryByText("(Teil)")).toBeNull();
    expect(screen.getByTestId("trend-icon", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("best-icon", { includeHiddenElements: true })).toBeTruthy();
  });

  it("shows the short word for a partial refueling", async () => {
    await renderRow({ consumption: { kind: "partial" } });

    expect(screen.getByText("(Teil)")).toBeTruthy();
    expect(screen.queryByTestId("trend-icon", { includeHiddenElements: true })).toBeNull();
  });

  it("speaks the bargain after the station, then consumption, trend and best value", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "better", isBest: true, averageMlPer100Km: 7000 },
      isBargain: true,
    });

    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toMatch(
      /Aral Musterstadt, Schnäppchen, .*6,4 Liter pro 100 Kilometer.*besser als im Schnitt.*Bester Verbrauch/,
    );
  });

  it("does not speak what is not there", async () => {
    await renderRow({ consumption: { kind: "start" } });

    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).not.toMatch(/Schnäppchen|Teilbetankung|Bester|Kilometer/);
  });

  it("shows the day big with the month below in a date column", async () => {
    await renderRow();

    expect(screen.getByText("18")).toBeTruthy();
    expect(screen.getByText("Nov.")).toBeTruthy();
    expect(screen.queryByText("18. Nov.")).toBeNull();
  });

  it("puts the date on its own line above the station at a large font", async () => {
    setFontScale(LARGE_FONT_SCALE);
    await renderRow();

    expect(screen.getByText("18. Nov.")).toBeTruthy();
    expect(screen.queryByText("18")).toBeNull();
  });

  it("hides the rail from screen readers and keeps the spoken label", async () => {
    await renderRow();

    const rail = screen.getByTestId("timeline-rail", { includeHiddenElements: true });
    expect(rail.props.accessibilityElementsHidden).toBe(true);
    expect(rail.props.importantForAccessibility).toBe("no-hide-descendants");
    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toMatch(
      /18\. November.*42,5 Liter, 1 Euro 74,9 Cent pro Liter, 74,33 Euro/,
    );
  });

  it("speaks the long date with the year only when it is not the current year", async () => {
    await renderRow({ refueling: { ...REFUELING, refueledOn: "2024-11-18" } });

    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toContain("18. November 2024");
    expect(screen.queryByText(/November/)).toBeNull();
  });

  it("explains the bargain in the spoken label", async () => {
    await renderRow({ isBargain: true });

    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toContain(
      "Aral Musterstadt, Schnäppchen, günstiger als der Monatsdurchschnitt, ",
    );
  });

  it("marks a refueling recorded offline with text and says so", async () => {
    await renderRow({ refueling: { ...REFUELING, syncState: "pending", syncError: null } });

    expect(screen.getByText("Noch nicht gesendet")).toBeTruthy();
    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toMatch(/^Noch nicht gesendet: Aral Musterstadt, /);
  });

  it("marks one that failed as not saved", async () => {
    await renderRow({ refueling: { ...REFUELING, syncState: "failed", syncError: "rejected" } });

    expect(screen.getByText("Nicht gespeichert")).toBeTruthy();
  });

  it("shows no sync mark on a stored refueling", async () => {
    await renderRow();

    expect(screen.queryByText("Noch nicht gesendet")).toBeNull();
  });
});
