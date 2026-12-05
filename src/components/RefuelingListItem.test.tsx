import { fireEvent, screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { Refueling } from "@/features/refuelings/types";
import { LARGE_FONT_SCALE } from "@/lib/fontScale";
import { renderWithProviders } from "@/test/renderWithProviders";

import { RefuelingListItem } from "./RefuelingListItem";
import type { RailPosition } from "./TimelineRail";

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
  consumption?: RefuelingConsumption;
  insight?: ConsumptionInsight;
  isBargain?: boolean;
  position?: RailPosition;
  onPress?: () => void;
};

async function renderRow({
  consumption,
  insight,
  isBargain = false,
  position = "middle",
  onPress,
}: RowProps = {}) {
  await renderWithProviders(
    <RefuelingListItem
      refueling={REFUELING}
      consumption={consumption}
      insight={insight}
      isBargain={isBargain}
      position={position}
      onPress={onPress ?? jest.fn()}
    />,
  );
}

const DEFAULT_WINDOW = Dimensions.get("window");

/** Jest's default font scale is 2, so layout tests set the scale they need. */
function setFontScale(fontScale: number) {
  Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale } });
}

describe("RefuelingListItem", () => {
  beforeEach(() => setFontScale(1));
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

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

  it("shows at most two badges and drops the bargain first", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "better", isBest: true, averageMlPer100Km: 7000 },
      isBargain: true,
    });

    expect(screen.getByText(/6,4.*100.*km/)).toBeTruthy();
    expect(screen.getByText("Bester Verbrauch")).toBeTruthy();
    expect(screen.queryByText("Schnäppchen")).toBeNull();
  });

  it("keeps consumption and bargain when the row is not the best", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "equal", isBest: false, averageMlPer100Km: 6400 },
      isBargain: true,
    });

    expect(screen.getByText(/6,4.*100.*km/)).toBeTruthy();
    expect(screen.getByText("Schnäppchen")).toBeTruthy();
  });

  it("shows the bargain alone on a row without consumption", async () => {
    await renderRow({ consumption: { kind: "start" }, isBargain: true });

    expect(screen.getByText("Schnäppchen")).toBeTruthy();
  });

  it("speaks only the badges that are shown", async () => {
    await renderRow({
      consumption: INTERVAL,
      insight: { trend: "better", isBest: true, averageMlPer100Km: 7000 },
      isBargain: true,
    });

    const row = screen.getByRole("button", { name: /Aral Musterstadt/ });
    expect(row.props.accessibilityLabel).toContain("Bester Verbrauch");
    expect(row.props.accessibilityLabel).not.toContain("Schnäppchen");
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
    expect(row.props.accessibilityLabel).toMatch(/18\. Nov\..*42,5.*L.*1 Euro 74,9 Cent pro Liter/);
  });
});
