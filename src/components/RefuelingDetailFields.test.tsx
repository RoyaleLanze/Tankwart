import { fireEvent, screen } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

import type { RefuelingFormValues } from "@/features/refuelings/logic/formValues";
import type { RefuelingInput } from "@/features/refuelings/types";
import { renderWithProviders } from "@/test/renderWithProviders";

import { RefuelingDetailFields } from "./RefuelingDetailFields";

type Element = ReturnType<typeof screen.getByLabelText>;

type Callbacks = Pick<
  React.ComponentProps<typeof RefuelingDetailFields>,
  "onStationLayout" | "onStationFocusChange"
>;

function Harness(callbacks: Callbacks) {
  const { control, setFocus } = useForm<RefuelingFormValues, unknown, RefuelingInput>();
  return <RefuelingDetailFields control={control} setFocus={setFocus} {...callbacks} />;
}

/** The nearest ancestor with an onLayout handler, i.e. the View around the station field. */
function blockAround(element: Element): Element {
  let node = element.parent;
  while (node && !node.props.onLayout) node = node.parent;
  if (!node) throw new Error("no layout block around the field");
  return node;
}

describe("RefuelingDetailFields station callbacks", () => {
  it("reports focus and blur of the station field", async () => {
    const onStationFocusChange = jest.fn();
    await renderWithProviders(<Harness onStationFocusChange={onStationFocusChange} />);
    const field = screen.getByLabelText("Tankstelle");

    await fireEvent(field, "focus");
    expect(onStationFocusChange).toHaveBeenLastCalledWith(true);
    await fireEvent(field, "blur");
    expect(onStationFocusChange).toHaveBeenLastCalledWith(false);
  });

  it("passes the layout of the block around the station field", async () => {
    const onStationLayout = jest.fn();
    await renderWithProviders(<Harness onStationLayout={onStationLayout} />);
    const layout = { nativeEvent: { layout: { x: 0, y: 10, width: 100, height: 80 } } };

    await fireEvent(blockAround(screen.getByLabelText("Tankstelle")), "layout", layout);

    expect(onStationLayout).toHaveBeenCalledWith(layout);
  });
});
