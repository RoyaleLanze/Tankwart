import { screen } from "@testing-library/react-native";
import { BackHandler } from "react-native";

import { MAX_PLACE_RESULTS } from "@/features/stations/logic/placeSearch";
import { renderWithProviders } from "@/test/renderWithProviders";

import { PlaceChoices } from "./PlaceChoices";

const PLACES = [
  { label: "Hausen (Bayern)", lat: 49.1, lng: 11.2 },
  { label: "Hausen (Hessen)", lat: 50.1, lng: 8.9 },
];

const manyPlaces = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ label: `Hausen ${i}`, lat: 49 + i, lng: 11 }));
const HINT = "Dein Ort ist nicht dabei? Gib die Postleitzahl ein.";

describe("PlaceChoices", () => {
  it("hints at the postcode when the list is full", async () => {
    await renderWithProviders(
      <PlaceChoices
        places={manyPlaces(MAX_PLACE_RESULTS)}
        onChoose={jest.fn()}
        onCancel={jest.fn()}
      />,
    );

    expect(screen.getByText(HINT)).toBeOnTheScreen();
  });

  it("shows no hint when fewer places than the maximum match", async () => {
    await renderWithProviders(
      <PlaceChoices
        places={manyPlaces(MAX_PLACE_RESULTS - 1)}
        onChoose={jest.fn()}
        onCancel={jest.fn()}
      />,
    );

    expect(screen.queryByText(HINT)).toBeNull();
  });

  it("cancels on the Android back key and marks the press as handled", async () => {
    const handlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
      handlers.push(handler);
      return { remove: jest.fn() };
    });
    const onCancel = jest.fn();
    await renderWithProviders(
      <PlaceChoices places={PLACES} onChoose={jest.fn()} onCancel={onCancel} />,
    );

    expect(screen.getByText("Hausen (Bayern)")).toBeOnTheScreen();
    expect(handlers.at(-1)?.(undefined as never)).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
