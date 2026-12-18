import { screen, userEvent, waitFor } from "@testing-library/react-native";

import { renderWithProviders } from "@/test/renderWithProviders";

import { FilterMenuChip } from "./FilterMenuChip";

const OPTIONS = [
  { value: 2, label: "2 km" },
  { value: 5, label: "5 km" },
  { value: 10, label: "10 km" },
] as const;

function renderChip(onChange = jest.fn(), highlighted = false) {
  return renderWithProviders(
    <FilterMenuChip
      groupLabel="Umkreis"
      options={OPTIONS}
      value={5}
      onChange={onChange}
      highlighted={highlighted}
    />,
  );
}

describe("FilterMenuChip", () => {
  it("names group and chosen value for the screen reader and starts collapsed", async () => {
    await renderChip();

    expect(screen.getByRole("button", { name: "Umkreis: 5 km" })).toBeOnTheScreen();
    expect(screen.queryByRole("menuitem")).not.toBeOnTheScreen();
  });

  it("opens a menu with the chosen entry selected", async () => {
    await renderChip();

    await userEvent.setup().press(screen.getByRole("button", { name: "Umkreis: 5 km" }));

    expect(screen.getAllByRole("menuitem")).toHaveLength(OPTIONS.length);
    expect(screen.getByRole("menuitem", { name: /5 km/, selected: true })).toBeOnTheScreen();
    expect(screen.getByRole("menuitem", { name: /10 km/, selected: false })).toBeOnTheScreen();
  });

  it("reports the picked value and closes the menu", async () => {
    const onChange = jest.fn();
    await renderChip(onChange);
    const user = userEvent.setup();

    await user.press(screen.getByRole("button", { name: "Umkreis: 5 km" }));
    await user.press(screen.getByRole("menuitem", { name: "10 km" }));

    expect(onChange).toHaveBeenCalledWith(10);
    // Paper's menu fades out before it unmounts.
    await waitFor(() => expect(screen.queryByRole("menuitem")).not.toBeOnTheScreen());
  });

  it("is not selected by default", async () => {
    await renderChip();

    expect(
      screen.getByRole("button", { name: "Umkreis: 5 km", selected: false }),
    ).toBeOnTheScreen();
  });

  it("is selected when highlighted", async () => {
    await renderChip(jest.fn(), true);

    expect(screen.getByRole("button", { name: "Umkreis: 5 km", selected: true })).toBeOnTheScreen();
  });

  it("announces that it is expandable and whether the menu is open", async () => {
    await renderChip();
    const user = userEvent.setup();

    expect(
      screen.getByRole("button", { name: "Umkreis: 5 km", expanded: false }),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole("button", { name: "Umkreis: 5 km" }));
    expect(screen.getByRole("button", { name: "Umkreis: 5 km", expanded: true })).toBeOnTheScreen();
  });
});
