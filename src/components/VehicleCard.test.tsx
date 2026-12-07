import { fireEvent, screen } from "@testing-library/react-native";

import type { Vehicle } from "@/features/vehicles/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { VehicleCard } from "./VehicleCard";

const VEHICLE: Vehicle = {
  id: "v1",
  name: "Golf",
  fuelType: "diesel",
  initialOdometerKm: 1000,
  tankCapacityMl: 50000,
  makeModel: null,
  licensePlate: "WES-GT 740",
  manufacturerConsumptionMlPer100Km: null,
  createdAt: "2026-01-01T00:00:00Z",
};

function renderCard(isActive: boolean, onSetActive = jest.fn()) {
  return renderWithProviders(
    <VehicleCard
      vehicle={VEHICLE}
      isActive={isActive}
      onSetActive={onSetActive}
      figures={{ status: "loading" }}
      onRetryFigures={jest.fn()}
      onEdit={jest.fn()}
      onDelete={jest.fn()}
    />,
  );
}

describe("VehicleCard", () => {
  it("shows the active vehicle as text and offers no switch button", async () => {
    await renderCard(true);
    expect(screen.getByText("Aktiv")).toBeOnTheScreen();
    expect(screen.queryByText("Als aktiv setzen")).toBeNull();
  });

  it("labels the active badge with the vehicle name for screen readers", async () => {
    await renderCard(true);
    expect(screen.getByLabelText("Golf ist das aktive Fahrzeug")).toBeOnTheScreen();
  });

  it("offers a button with the vehicle name that calls onSetActive", async () => {
    const onSetActive = jest.fn();
    await renderCard(false, onSetActive);
    expect(screen.queryByText("Aktiv")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Golf als aktives Fahrzeug setzen" }));
    expect(onSetActive).toHaveBeenCalledTimes(1);
  });
});
