import { fireEvent, screen } from "@testing-library/react-native";

import type { Refueling } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HomeLastRefuelingCard } from "./HomeLastRefuelingCard";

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

describe("HomeLastRefuelingCard", () => {
  it("shows station, liters and total", async () => {
    await renderWithProviders(<HomeLastRefuelingCard refueling={REFUELING} onPress={jest.fn()} />);

    expect(screen.getByText("Letzte Betankung")).toBeTruthy();
    expect(screen.getByText("Aral Musterstadt")).toBeTruthy();
    expect(screen.getByText(/42,5.*L/)).toBeTruthy();
    expect(screen.getByText(/74,33.*€/)).toBeTruthy();
  });

  it("is one button that speaks station, liters and total, and opens the entry", async () => {
    const onPress = jest.fn();
    await renderWithProviders(<HomeLastRefuelingCard refueling={REFUELING} onPress={onPress} />);

    const card = screen.getByRole("button", {
      name: /Letzte Betankung: Aral Musterstadt.*42,5.*L.*74,33.*€/,
    });
    fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  describe("with a fixed today", () => {
    beforeEach(() => {
      // Only the clock is faked; timers stay real so rendering and effects run as usual.
      jest.useFakeTimers({
        now: new Date(2026, 11, 3),
        doNotFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "setImmediate"],
      });
    });
    afterEach(() => jest.useRealTimers());

    it("names the year of a refueling from an earlier year", async () => {
      const old = { ...REFUELING, refueledOn: "2025-01-10" };
      await renderWithProviders(<HomeLastRefuelingCard refueling={old} onPress={jest.fn()} />);

      expect(screen.getByText(/10\. Januar 2025/)).toBeTruthy();
    });

    it("omits the year of a refueling from the current year", async () => {
      await renderWithProviders(
        <HomeLastRefuelingCard refueling={REFUELING} onPress={jest.fn()} />,
      );

      expect(screen.getByText(/18\. Nov\. · /)).toBeTruthy();
    });
  });
});
