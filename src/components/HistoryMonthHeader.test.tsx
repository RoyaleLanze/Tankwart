import { screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { LARGE_FONT_SCALE } from "@/lib/fontScale";
import { renderWithProviders } from "@/test/renderWithProviders";

import { HistoryMonthHeader } from "./HistoryMonthHeader";

const DEFAULT_WINDOW = Dimensions.get("window");

describe("HistoryMonthHeader", () => {
  afterEach(() => Dimensions.set({ window: DEFAULT_WINDOW }));

  it("shows the month as a pill, total, count and liters on the right", async () => {
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={3}
        volumeMl={112500}
        totalCents={18240}
        isFirst
      />,
    );

    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByText(/182,40.*€/)).toBeTruthy();
    expect(screen.getByText(/3.*Betankungen.*112,5.*L/)).toBeTruthy();
  });

  it("is one header element that speaks month, count, liters and total without separators", async () => {
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={2}
        volumeMl={66800}
        totalCents={11269}
        isFirst={false}
      />,
    );

    const header = screen.getByRole("header");
    expect(header.props.accessibilityLabel).toBe(
      "November 2026: 2\u00A0Betankungen, 66,8 Liter, 112,69\u00A0€",
    );
  });

  it("breaks after the total instead of before a separator at a large font", async () => {
    Dimensions.set({ window: { ...DEFAULT_WINDOW, fontScale: LARGE_FONT_SCALE } });
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={2}
        volumeMl={66800}
        totalCents={11269}
        isFirst={false}
      />,
    );

    expect(screen.getByText(/2.*Betankungen.*66,8.*L/).props.children).toContain("\n");
  });
});
