import { screen, userEvent } from "@testing-library/react-native";

import type { SavingsSettings } from "@/features/stations/logic/savingsSettings";
import { renderWithProviders } from "@/test/renderWithProviders";

import { TankShareChip } from "./TankShareChip";

const DEFAULTS: SavingsSettings = { tankSharePercent: 80, detourSetting: "on" };

function renderChip(settings = DEFAULTS, onChange = jest.fn()) {
  return renderWithProviders(<TankShareChip settings={settings} onChange={onChange} />);
}

describe("TankShareChip", () => {
  it("shows the share and announces it with the state of the detour", async () => {
    await renderChip();
    expect(screen.getByText(/Tankmenge\s80\s%/)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Tankmenge: 80 Prozent, Umweg wird eingerechnet" }),
    ).toBeOnTheScreen();
  });

  it("announces a switched-off detour", async () => {
    await renderChip({ tankSharePercent: 50, detourSetting: "off" });
    expect(screen.getByText(/Tankmenge\s50\s%\s·\sohne Umweg/)).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Tankmenge: 50 Prozent, Umweg wird nicht eingerechnet" }),
    ).toBeOnTheScreen();
  });

  it("lists the four amounts and the switch, with the states as accessibility state", async () => {
    await renderChip();
    await userEvent.setup().press(screen.getByRole("button", { name: /^Tankmenge:/ }));

    expect(screen.getAllByRole("menuitem")).toHaveLength(4);
    expect(screen.getByRole("menuitem", { name: /^80\s%/, selected: true })).toBeOnTheScreen();
    expect(screen.getByRole("menuitem", { name: /^50\s%$/, selected: false })).toBeOnTheScreen();
    expect(
      screen.getByRole("switch", { name: "Umweg einrechnen", checked: true }),
    ).toBeOnTheScreen();
  });

  it("reports the picked amount without touching the switch", async () => {
    const onChange = jest.fn();
    await renderChip(DEFAULTS, onChange);
    const user = userEvent.setup();

    await user.press(screen.getByRole("button", { name: /^Tankmenge:/ }));
    await user.press(screen.getByRole("menuitem", { name: /^25\s%$/ }));

    expect(onChange).toHaveBeenCalledWith({ tankSharePercent: 25 });
  });

  it("turns the detour off and on again from the switch", async () => {
    const onChange = jest.fn();
    await renderChip(DEFAULTS, onChange);
    const user = userEvent.setup();

    await user.press(screen.getByRole("button", { name: /^Tankmenge:/ }));
    await user.press(screen.getByRole("switch", { name: "Umweg einrechnen" }));

    expect(onChange).toHaveBeenCalledWith({ detourSetting: "off" });
  });

  it("offers to turn the detour on when it is off", async () => {
    const onChange = jest.fn();
    await renderChip({ tankSharePercent: 80, detourSetting: "off" }, onChange);
    const user = userEvent.setup();

    await user.press(screen.getByRole("button", { name: /^Tankmenge:/ }));
    await user.press(screen.getByRole("switch", { name: "Umweg einrechnen", checked: false }));

    expect(onChange).toHaveBeenCalledWith({ detourSetting: "on" });
  });
});
