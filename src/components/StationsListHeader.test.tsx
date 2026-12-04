import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { StationsListHeader } from "./StationsListHeader";

const SELECTION = { fuelType: "diesel", radiusKm: 5, sortOrder: "price" } as const;
const REFRESH_LABEL = "Preise aktualisieren";

function renderHeader(refreshing: boolean, onRefresh = jest.fn()) {
  return renderWithProviders(
    <StationsListHeader
      selection={SELECTION}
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
});
