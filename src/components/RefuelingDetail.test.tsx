import { screen } from "@testing-library/react-native";

import type { Refueling } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { RefuelingDetail } from "./RefuelingDetail";

const REFUELING: Refueling = {
  id: "r1",
  vehicleId: "v1",
  createdAt: "2026-11-18T10:00:00Z",
  receiptPath: null,
  refueledOn: "2026-11-18",
  volumeMl: 42_500,
  pricePerLiterTenthCents: 1749,
  totalCents: 7433,
  odometerKm: 84_230,
  stationName: "Aral Musterstadt",
  stationId: null,
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
};

describe("RefuelingDetail", () => {
  it("speaks the odometer and the interval basis with units in words", async () => {
    await renderWithProviders(
      <RefuelingDetail
        refueling={REFUELING}
        consumption={{ kind: "interval", mlPer100Km: 6400, volumeMl: 42_500, distanceKm: 664 }}
        insight={undefined}
        receipt={null}
      />,
    );

    expect(screen.getByText("84.230 km")).toBeOnTheScreen();
    expect(screen.getByLabelText("Kilometerstand: 84.230 Kilometer")).toBeTruthy();
    expect(screen.getByLabelText("664 Kilometer mit 42,5 Liter")).toBeTruthy();
    expect(screen.getByLabelText("Gesamtbetrag: 74,33 Euro")).toBeTruthy();
  });

  it("says why a queued refueling has no actions yet", async () => {
    await renderWithProviders(
      <RefuelingDetail
        refueling={{ ...REFUELING, syncState: "pending", syncError: null }}
        consumption={undefined}
        insight={undefined}
        receipt={null}
      />,
    );

    expect(screen.getByText("Noch nicht gesendet")).toBeOnTheScreen();
    expect(screen.getByText(/sobald du online bist/)).toBeOnTheScreen();
  });

  it("shows why sending failed", async () => {
    await renderWithProviders(
      <RefuelingDetail
        refueling={{ ...REFUELING, syncState: "failed", syncError: "odometerDuplicateSameDay" }}
        consumption={undefined}
        insight={undefined}
        receipt={null}
      />,
    );

    expect(screen.getByText("Nicht gespeichert")).toBeOnTheScreen();
    expect(screen.getByText(/schon eine Betankung mit diesem Kilometerstand/)).toBeOnTheScreen();
  });
});
