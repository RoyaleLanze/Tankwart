import { createRef } from "react";
import { StyleSheet } from "react-native";
import { fireEvent, screen } from "@testing-library/react-native";

import type { PlaceSearchModel } from "@/features/stations/types";
import type { ViewRef } from "@/lib/useFocusAfterCancel";
import { renderWithProviders } from "@/test/renderWithProviders";

import { PlaceSearchPanel, type PlaceFieldRef } from "./PlaceSearchPanel";

function model(overrides: Partial<PlaceSearchModel> = {}): PlaceSearchModel {
  return {
    query: "Ulm",
    onQueryChange: jest.fn(),
    onSubmit: jest.fn(),
    problem: null,
    choices: null,
    onChoose: jest.fn(),
    onCancelChoice: jest.fn(),
    originLabel: null,
    onUseDevice: jest.fn(),
    ...overrides,
  };
}

const renderPanel = (placeSearch: PlaceSearchModel) =>
  renderWithProviders(
    <PlaceSearchPanel
      placeSearch={placeSearch}
      fieldRef={createRef() as PlaceFieldRef}
      a11yTargetRef={createRef() as ViewRef}
    />,
  );

describe("PlaceSearchPanel", () => {
  it("submits from the keyboard", async () => {
    const placeSearch = model();
    await renderPanel(placeSearch);

    fireEvent(screen.getByLabelText("Ort oder PLZ"), "submitEditing");

    expect(placeSearch.onSubmit).toHaveBeenCalledTimes(1);
  });

  it("submits from the magnifier icon", async () => {
    const placeSearch = model();
    await renderPanel(placeSearch);

    fireEvent.press(screen.getByLabelText("Ort suchen"));

    expect(placeSearch.onSubmit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["tooShort", "Gib mindestens 2 Zeichen ein."],
    ["notFound", "Ort nicht gefunden. Versuche die PLZ."],
    ["loadError", "Die Ortsliste konnte nicht geladen werden. Versuche es erneut."],
  ] as const)("shows the text for the problem %s", async (problem, text) => {
    await renderPanel(model({ problem }));

    expect(screen.getByText(text)).toBeOnTheScreen();
  });

  it("shows no error text without a problem", async () => {
    await renderPanel(model());

    expect(screen.queryByText(/Zeichen ein|nicht gefunden|konnte nicht/)).toBeNull();
  });

  it("shows the origin line with the way back to the device", async () => {
    const placeSearch = model({ originLabel: "Ulm" });
    await renderPanel(placeSearch);

    expect(screen.getByText("Tankstellen bei Ulm")).toBeOnTheScreen();
    fireEvent.press(screen.getByText("Meinen Standort verwenden"));
    expect(placeSearch.onUseDevice).toHaveBeenCalledTimes(1);
  });

  it("hides the origin line while a choice is open", async () => {
    await renderPanel(model({ originLabel: "Ulm", choices: [{ label: "Ulm", lat: 1, lng: 2 }] }));

    expect(screen.queryByText("Tankstellen bei Ulm")).toBeNull();
  });

  it("shows no origin line without a place", async () => {
    await renderPanel(model());

    expect(screen.queryByText(/Tankstellen bei/)).toBeNull();
  });
});

// Paper's outline starts 6 dp below the top, so the input is 54 dp for a 56 dp outline.
const INPUT_HEIGHT_FOR_56_DP_OUTLINE = 54;

describe("PlaceSearchPanel height", () => {
  it("gives the field a 56 dp outline", async () => {
    await renderPanel(model());

    const style = StyleSheet.flatten(screen.getByLabelText("Ort oder PLZ").props.style);
    expect(style.height).toBe(INPUT_HEIGHT_FOR_56_DP_OUTLINE);
  });
});
