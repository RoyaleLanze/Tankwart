import { useWindowDimensions } from "react-native";

/**
 * From this system font scale on, side-by-side layouts (tiles, figure columns, text next to a
 * button) no longer fit a phone width and stack instead (issue #55). Measured on a Pixel 8:
 * three KPI tiles break words at 1.3, so the threshold lies below it.
 */
export const LARGE_FONT_SCALE = 1.2;

export function isLargeFont(fontScale: number): boolean {
  return fontScale >= LARGE_FONT_SCALE;
}

/** True while the user's system font size is large enough that rows must stack. */
export function useIsLargeFont(): boolean {
  return isLargeFont(useWindowDimensions().fontScale);
}
