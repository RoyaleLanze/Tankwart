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

  it("is one header element for TalkBack", async () => {
    await renderWithProviders(
      <HistoryMonthHeader month="2026-12" refuelingCount={1} volumeMl={43200} totalCents={7354} />,
    );

    expect(screen.getByRole("header")).toBeTruthy();
    expect(screen.getByText(/1.*Betankung\b/)).toBeTruthy();
  });
});
