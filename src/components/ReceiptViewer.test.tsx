import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { ReceiptViewer } from "./ReceiptViewer";

const OPEN_LABEL = "Beleg im Vollbild anzeigen";
const CLOSE_LABEL = "Vollbild schließen";
const URI = "https://example.test/receipt.jpg";

describe("ReceiptViewer", () => {
  it("opens the photo on tap once it is loaded and closes it with the button", async () => {
    await renderWithProviders(<ReceiptViewer uri={URI} isLoading={false} loadFailed={false} />);
    await fireEvent(screen.getByRole("image", { name: "Foto des Belegs" }), "load");

    await fireEvent.press(screen.getByRole("button", { name: OPEN_LABEL }));
    expect(screen.getAllByRole("image", { name: "Foto des Belegs" })).toHaveLength(2);
    await fireEvent.press(screen.getByRole("button", { name: CLOSE_LABEL }));

    expect(screen.queryByRole("button", { name: CLOSE_LABEL })).toBeNull();
  });

  it("is not openable while the photo is still drawing", async () => {
    await renderWithProviders(<ReceiptViewer uri={URI} isLoading={false} loadFailed={false} />);

    expect(screen.queryByRole("button", { name: OPEN_LABEL })).toBeNull();
  });

  it("is not openable while the link is loading", async () => {
    await renderWithProviders(<ReceiptViewer uri={null} isLoading loadFailed={false} />);

    expect(screen.queryByRole("button", { name: OPEN_LABEL })).toBeNull();
  });

  it("is not openable when the link failed", async () => {
    await renderWithProviders(<ReceiptViewer uri={null} isLoading={false} loadFailed />);

    expect(screen.queryByRole("button", { name: OPEN_LABEL })).toBeNull();
  });
});
