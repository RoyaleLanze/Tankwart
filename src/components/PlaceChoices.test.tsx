import { screen } from "@testing-library/react-native";
import { BackHandler } from "react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { PlaceChoices } from "./PlaceChoices";

const PLACES = [
  { label: "Hausen (Bayern)", lat: 49.1, lng: 11.2 },
  { label: "Hausen (Hessen)", lat: 50.1, lng: 8.9 },
];

describe("PlaceChoices", () => {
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
