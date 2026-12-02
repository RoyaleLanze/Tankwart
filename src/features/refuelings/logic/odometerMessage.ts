// Validation issues travel through zod and react-hook-form as a plain string (`message`). A
// neighbour error needs its bounds at the end of that path, so they ride along in the string.
import type { OdometerError } from "./rules";

const SEPARATOR = ":";
const BOUND_SEGMENTS = 2;
const WHOLE_NUMBER = /^\d+$/;

/** "odometerNotAbovePrevious:84000:" (min only); the bare code if there are no bounds. */
export function encodeOdometerError({ code, minKm, maxKm }: OdometerError): string {
  if (minKm === undefined && maxKm === undefined) return code;
  return [code, minKm ?? "", maxKm ?? ""].join(SEPARATOR);
}

/** An empty segment is no bound (undefined), anything but a finite whole number is malformed (null). */
function parseBound(segment: string): number | undefined | null {
  if (segment === "") return undefined;
  const km = Number(segment);
  return WHOLE_NUMBER.test(segment) && Number.isFinite(km) ? km : null;
}

/**
 * Inverse of encodeOdometerError. A message without bounds, with a malformed bound or with
 * extra segments comes back as the bare code: no bounds is safer than wrong bounds.
 */
export function decodeOdometerMessage(message: string): {
  code: string;
  minKm?: number;
  maxKm?: number;
} {
  const [code = "", ...segments] = message.split(SEPARATOR);
  if (segments.length !== BOUND_SEGMENTS) return { code };
  const [minKm, maxKm] = segments.map(parseBound);
  if (minKm === null || maxKm === null) return { code };
  return { code, ...(minKm !== undefined && { minKm }), ...(maxKm !== undefined && { maxKm }) };
}
