import { screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { HistoryMonthHeader } from "./HistoryMonthHeader";

describe("HistoryMonthHeader", () => {
  it("shows month and total on the first line, count and liters below", async () => {
    await renderWithProviders(
      <HistoryMonthHeader
        month="2026-11"
        refuelingCount={3}
        volumeMl={112500}
        totalCents={18240}
      />,
    );

    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByText(/182,40.*€/)).toBeTruthy();
    expect(screen.getByText(/3.*Betankungen.*112,5.*L/)).toBeTruthy();
  });

  it("is one header element that speaks month, count, liters and total without separators", async () => {
    await renderWithProviders(
      <HistoryMonthHeader month="2026-11" refuelingCount={2} volumeMl={66800} totalCents={11269} />,
    );

    const header = screen.getByRole("header");
    expect(header.props.accessibilityLabel).toBe(
      "November 2026: 2\u00A0Betankungen, 66,8 Liter, 112,69\u00A0€",
    );
  });
});
