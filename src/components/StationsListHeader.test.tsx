import { screen, userEvent } from "@testing-library/react-native";

import type { StationsSelection } from "@/features/stations/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { StationsListHeader } from "./StationsListHeader";

const SELECTION: StationsSelection = {
  fuelType: "diesel",
  radiusKm: 5,
  sortOrder: "price",
  detourIncluded: false,
  tankSharePercent: 80,
  detourSetting: "on",
};
const REFRESH_LABEL = "Preise aktualisieren";

function renderHeader(refreshing: boolean, onRefresh = jest.fn(), selection = SELECTION) {
  return renderWithProviders(
    <StationsListHeader
      selection={selection}
      fetchedAt={new Date(2026, 11, 3, 9)}
      approximate={false}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {null}
    </StationsListHeader>,
  );
}

describe("StationsListHeader", () => {
  it("asks for a refresh when the refresh button is tapped", async () => {
    const onRefresh = jest.fn();
    await renderHeader(false, onRefresh);

    await userEvent.setup().press(screen.getByLabelText(REFRESH_LABEL));

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("locks the refresh button while a refresh is running", async () => {
    const onRefresh = jest.fn();
    await renderHeader(true, onRefresh);
    const button = screen.getByLabelText(REFRESH_LABEL);

    await userEvent.setup().press(button);

    expect(button).toBeDisabled();
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it.each([
    [true, "Größte Ersparnis inkl. Umweg zuerst"],
    [false, "Günstigste geöffnete zuerst"],
  ])(
    "names the detour in the savings order only if it counts (%s)",
    async (detourIncluded, text) => {
      await renderHeader(false, jest.fn(), { ...SELECTION, sortOrder: "savings", detourIncluded });
      expect(screen.getByText(text)).toBeOnTheScreen();
    },
  );
});
