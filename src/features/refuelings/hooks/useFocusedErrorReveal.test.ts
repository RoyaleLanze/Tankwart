import { act, renderHook } from "@testing-library/react-native";
import { useController, useForm } from "react-hook-form";

import type { RevealField } from "../logic/focusedField";
import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";
import { useFocusedErrorReveal } from "./useFocusedErrorReveal";

type Initial = { focusedField: RevealField | null; odometerKm?: string; stationName?: string };

/** A real form whose odometer and station are required, so a save attempt fails while empty. */
async function setup({ focusedField, odometerKm = "", stationName = "" }: Initial) {
  const stop = jest.fn();
  const revealTarget = jest.fn(() => stop);
  const hook = await renderHook(
    (props: { focusedField: RevealField | null }) => {
      const form = useForm<RefuelingFormValues, unknown, RefuelingInput>({
        defaultValues: { odometerKm, stationName } as RefuelingFormValues,
      });
      const rules = { required: "required" };
      useController({ control: form.control, name: "odometerKm", rules });
      useController({ control: form.control, name: "stationName", rules });
      useFocusedErrorReveal(form.control, props.focusedField, revealTarget);
      return form;
    },
    { initialProps: { focusedField } },
  );
  const submit = () => act(() => hook.result.current.handleSubmit(() => undefined)());
  return { hook, submit, revealTarget, stop };
}

describe("useFocusedErrorReveal", () => {
  it("reveals the odometer when it is focused and has an error", async () => {
    const { submit, revealTarget } = await setup({ focusedField: "odometerKm" });

    await submit();

    expect(revealTarget).toHaveBeenCalledWith("odometerKm");
  });

  it("reveals the station when it is focused and has an error", async () => {
    const { submit, revealTarget } = await setup({ focusedField: "stationName" });

    await submit();

    expect(revealTarget).toHaveBeenCalledWith("stationName");
  });

  it("does nothing for a focused field without an error", async () => {
    const { submit, revealTarget } = await setup({
      focusedField: "stationName",
      stationName: "Aral",
    });

    await submit();

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("does nothing for the error of a field that is not focused", async () => {
    const { submit, revealTarget } = await setup({
      focusedField: "odometerKm",
      odometerKm: "1000",
    });

    await submit();

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("does nothing when no field is focused", async () => {
    const { submit, revealTarget } = await setup({ focusedField: null });

    await submit();

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("starts when the field gets the focus", async () => {
    const { hook, submit, revealTarget } = await setup({ focusedField: null });
    await submit();

    await hook.rerender({ focusedField: "stationName" });

    expect(revealTarget).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenCalledWith("stationName");
  });

  it("stops when the focus moves to another field", async () => {
    const { hook, submit, stop, revealTarget } = await setup({ focusedField: "odometerKm" });
    await submit();

    await hook.rerender({ focusedField: "stationName" });

    expect(stop).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenLastCalledWith("stationName");
  });

  it("stops when the focus is lost", async () => {
    const { hook, submit, stop } = await setup({ focusedField: "stationName" });
    await submit();

    await hook.rerender({ focusedField: null });

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("stops when the error is fixed", async () => {
    const { hook, submit, stop, revealTarget } = await setup({ focusedField: "stationName" });
    await submit();

    await act(() => hook.result.current.setValue("stationName", "Aral", { shouldValidate: true }));

    expect(stop).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenCalledTimes(1);
  });

  it("reveals again after another save attempt with the same error", async () => {
    const { submit, revealTarget, stop } = await setup({ focusedField: "stationName" });
    await submit();
    expect(revealTarget).toHaveBeenCalledTimes(1);

    await submit();

    expect(stop).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenCalledTimes(2);
  });
});
