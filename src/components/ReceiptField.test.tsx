import { screen } from "@testing-library/react-native";

import type { ReceiptFieldModel } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ReceiptField } from "./ReceiptField";

const model: ReceiptFieldModel = {
  hasPhoto: false,
  uri: null,
  isLoading: false,
  loadFailed: false,
  cameraProblem: "denied",
  hasPendingChange: false,
  onTake: jest.fn(),
  onRemove: jest.fn(),
  onOpenSettings: jest.fn(),
};

describe("ReceiptField", () => {
  it("shows the denied camera hint and the settings button above the take button", async () => {
    await renderWithProviders(<ReceiptField {...model} disabled={false} />);

    const rendered = JSON.stringify(screen.toJSON());
    const position = (text: string) => rendered.indexOf(text);

    expect(position("Ohne Zugriff auf die Kamera")).toBeGreaterThan(-1);
    expect(position("Einstellungen öffnen")).toBeGreaterThan(position("Ohne Zugriff"));
    expect(rendered.lastIndexOf("Foto aufnehmen")).toBeGreaterThan(position("Einstellungen öffnen"));
  });
});
