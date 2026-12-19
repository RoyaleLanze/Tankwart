import { fireEvent, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

import { lightTheme } from "@/lib/theme";
import { renderWithProviders } from "@/test/renderWithProviders";

import { ReceiptViewer } from "./ReceiptViewer";

const OPEN_LABEL = "Beleg im Vollbild anzeigen";
const CLOSE_LABEL = "Vollbild schließen";
const URI = "https://example.test/receipt.jpg";
// First test pays the one-off module transform for Modal/Paper icons on a cold Jest cache.
const COLD_START_TIMEOUT_MS = 15_000;

describe("ReceiptViewer", () => {
  it(
    "opens the photo on tap once it is loaded and closes it with the button",
    async () => {
      await renderWithProviders(<ReceiptViewer uri={URI} isLoading={false} loadFailed={false} />);
      await fireEvent(screen.getByRole("image", { name: "Foto des Belegs" }), "load");

      await fireEvent.press(screen.getByRole("button", { name: OPEN_LABEL }));
      expect(screen.getAllByRole("image", { name: "Foto des Belegs" })).toHaveLength(2);
      await fireEvent.press(screen.getByRole("button", { name: CLOSE_LABEL }));

      expect(screen.queryByRole("button", { name: CLOSE_LABEL })).toBeNull();
    },
    COLD_START_TIMEOUT_MS,
  );

  it("closes on the Android back button (onRequestClose)", async () => {
    await renderWithProviders(<ReceiptViewer uri={URI} isLoading={false} loadFailed={false} />);
    await fireEvent(screen.getByRole("image", { name: "Foto des Belegs" }), "load");
    await fireEvent.press(screen.getByRole("button", { name: OPEN_LABEL }));

    await fireEvent(screen.getByTestId("receipt-fullscreen"), "requestClose");

    expect(screen.queryByRole("button", { name: CLOSE_LABEL })).toBeNull();
  });

  it("stays open when a refetch brings a new link", async () => {
    await renderWithProviders(<ReceiptViewer uri={URI} isLoading={false} loadFailed={false} />);
    await fireEvent(screen.getByRole("image", { name: "Foto des Belegs" }), "load");
    await fireEvent.press(screen.getByRole("button", { name: OPEN_LABEL }));

    await screen.rerender(
      <PaperProvider theme={lightTheme}>
        <ReceiptViewer uri={`${URI}?token=2`} isLoading={false} loadFailed={false} />
      </PaperProvider>,
    );

    expect(screen.getByRole("button", { name: CLOSE_LABEL })).toBeTruthy();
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
