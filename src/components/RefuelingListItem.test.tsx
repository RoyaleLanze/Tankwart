import { fireEvent, screen } from "@testing-library/react-native";

import type { ConsumptionInsight } from "@/features/refuelings/logic/consumptionTrend";
import type { RefuelingConsumption } from "@/features/refuelings/logic/consumption";
import type { Refueling } from "@/features/refuelings/types";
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
  consumption?: RefuelingConsumption;
  insight?: ConsumptionInsight;
  isBargain?: boolean;
  onPress?: () => void;
};

async function renderRow({ consumption, insight, isBargain = false, onPress }: RowProps = {}) {
  await renderWithProviders(
    <RefuelingListItem
      refueling={REFUELING}
      consumption={consumption}
      insight={insight}
      isBargain={isBargain}
      onPress={onPress ?? jest.fn()}
    />,
  );
}

describe("RefuelingListItem", () => {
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
});
