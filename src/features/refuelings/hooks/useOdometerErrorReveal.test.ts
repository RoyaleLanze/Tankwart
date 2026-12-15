import { act, renderHook } from "@testing-library/react-native";
import { useController, useForm } from "react-hook-form";

import type { RefuelingFormValues } from "../logic/formValues";
import type { RefuelingInput } from "../types";
import { useOdometerErrorReveal } from "./useOdometerErrorReveal";

const EMPTY_VALUES = { odometerKm: "" } as RefuelingFormValues;

/** A real form whose odometer field is required, so a save attempt fails while it is empty. */
async function setup(initial: { isFocused: boolean; odometerKm: string }) {
  const stop = jest.fn();
  const revealTarget = jest.fn(() => stop);
  const hook = await renderHook(
    ({ isFocused }: { isFocused: boolean }) => {
      const form = useForm<RefuelingFormValues, unknown, RefuelingInput>({
        defaultValues: { ...EMPTY_VALUES, odometerKm: initial.odometerKm },
      });
      useController({ control: form.control, name: "odometerKm", rules: { required: "required" } });
      useOdometerErrorReveal(form.control, isFocused, revealTarget, "odometer");
      return form;
    },
    { initialProps: { isFocused: initial.isFocused } },
  );
  const submit = () => act(() => hook.result.current.handleSubmit(() => undefined)());
  return { hook, submit, revealTarget, stop };
}

describe("useOdometerErrorReveal", () => {
  it("reveals the block when the field is focused and has an error", async () => {
    const { submit, revealTarget } = await setup({ isFocused: true, odometerKm: "" });
    await submit();

    expect(revealTarget).toHaveBeenCalledWith("odometer");
  });

  it("does nothing for a focused field without an error", async () => {
    const { submit, revealTarget } = await setup({ isFocused: true, odometerKm: "1000" });
    await submit();

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("does nothing for an error in a field that is not focused", async () => {
    const { submit, revealTarget } = await setup({ isFocused: false, odometerKm: "" });
    await submit();

    expect(revealTarget).not.toHaveBeenCalled();
  });

  it("starts when the field gets the focus", async () => {
    const { hook, submit, revealTarget } = await setup({ isFocused: false, odometerKm: "" });
    const { rerender } = hook;
    await submit();

    await rerender({ isFocused: true });

    expect(revealTarget).toHaveBeenCalledTimes(1);
  });

  it("stops when the focus moves to another field", async () => {
    const { hook, submit, stop } = await setup({ isFocused: true, odometerKm: "" });
    const { rerender } = hook;
    await submit();

    await rerender({ isFocused: false });

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("stops when the error is fixed", async () => {
    const { hook, submit, stop } = await setup({ isFocused: true, odometerKm: "" });
    const { result } = hook;
    await submit();

    await act(() => result.current.setValue("odometerKm", "1000", { shouldValidate: true }));

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("reveals again after another save attempt with the same error", async () => {
    const { submit, revealTarget, stop } = await setup({ isFocused: true, odometerKm: "" });
    await submit();
    expect(revealTarget).toHaveBeenCalledTimes(1);

    await submit();

    expect(stop).toHaveBeenCalledTimes(1);
    expect(revealTarget).toHaveBeenCalledTimes(2);
  });
});
