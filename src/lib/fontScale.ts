import { useWindowDimensions } from "react-native";

/**
 * From this system font scale on, side-by-side layouts (tiles, figure columns, text next to a
 * button) no longer fit a phone width and stack instead (issue #55). Measured on a Pixel 8:
 * three KPI tiles break words at 1.3, so the threshold lies below it.
 */
export const LARGE_FONT_SCALE = 1.2;

/**
 * The stations header (place text next to the location button) is squeezed to about 230 px at
 * 1.15, the "Large" step of a Pixel, so it stacks earlier. Below 1.15 to stay clear of float
 * rounding of the system value.
 */
export const STATIONS_HEADER_STACK_SCALE = 1.1;

export function isLargeFont(fontScale: number): boolean {
  return fontScale >= LARGE_FONT_SCALE;
}

export function isStationsHeaderStacked(fontScale: number): boolean {
  return fontScale >= STATIONS_HEADER_STACK_SCALE;
}

/** True while the user's system font size is large enough that rows must stack. */
export function useIsLargeFont(): boolean {
  return isLargeFont(useWindowDimensions().fontScale);
}

/** True while the place text and the location button of the stations header must stack. */
export function useIsStationsHeaderStacked(): boolean {
  return isStationsHeaderStacked(useWindowDimensions().fontScale);
}
