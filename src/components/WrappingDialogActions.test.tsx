import { StyleSheet } from "react-native";
import { screen } from "@testing-library/react-native";
import { Button } from "react-native-paper";

import { renderWithProviders } from "@/test/renderWithProviders";

import { WrappingDialogActions } from "./WrappingDialogActions";

describe("WrappingDialogActions", () => {
  it("wraps its actions, confirm on top, instead of overflowing", async () => {
    await renderWithProviders(
      <WrappingDialogActions>
        <Button testID="cancel">Abbrechen</Button>
        <Button testID="confirm">Endgültig löschen</Button>
      </WrappingDialogActions>,
    );

    const containers = [];
    for (let node = screen.getByTestId("cancel").parent; node; node = node.parent) {
      containers.push(StyleSheet.flatten(node.props.style));
    }
    expect(containers).toContainEqual(
      expect.objectContaining({ flexWrap: "wrap-reverse", justifyContent: "flex-end" }),
    );
    expect(screen.getByText("Endgültig löschen")).toBeOnTheScreen();
  });
});
