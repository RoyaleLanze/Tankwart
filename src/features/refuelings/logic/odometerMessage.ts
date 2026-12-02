// Validation issues travel through zod and react-hook-form as a plain string (`message`). A
// neighbour error needs its bounds at the end of that path, so they ride along in the string.
import type { OdometerError } from "./rules";

const SEPARATOR = ":";

/** "odometerNotAbovePrevious:84000:" (min only); the bare code if there are no bounds. */
export function encodeOdometerError({ code, minKm, maxKm }: OdometerError): string {
  if (minKm === undefined && maxKm === undefined) return code;
  return [code, minKm ?? "", maxKm ?? ""].join(SEPARATOR);
}

/** Inverse of encodeOdometerError; a message without bounds comes back as the bare code. */
export function decodeOdometerMessage(message: string): {
  code: string;
  minKm?: number;
  maxKm?: number;
} {
  const [code = "", min = "", max = ""] = message.split(SEPARATOR);
  return {
    code,
    ...(min !== "" && { minKm: Number(min) }),
    ...(max !== "" && { maxKm: Number(max) }),
  };
}
