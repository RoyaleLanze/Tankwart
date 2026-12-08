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

/**
 * The home key figures stack from here, too: at 1.15 a six-digit distance such as "200.000" no
 * longer fits a third of the width and would break inside the number. Below 1.15 for the same
 * float-rounding reason as above.
 */
export const HOME_KPI_STACK_SCALE = 1.1;

/**
 * The station card stacks price and open badge under the texts from here: at 1.15 the address
 * already wraps and leaves the distance alone on a line (Pixel 8). Below 1.15 for the same
 * float-rounding reason as above.
 */
export const STATION_CARD_STACK_SCALE = 1.1;

/**
 * The two footer buttons of the station detail stack from here: in half the width the label
 * "Directions" breaks inside the word. Fits side by side at 1.3 (Pixel 8), checked on the emulator.
 */
export const STATION_FOOTER_STACK_SCALE = 1.5;

export function isFontScaleFrom(fontScale: number, threshold: number): boolean {
  return fontScale >= threshold;
}

export function isLargeFont(fontScale: number): boolean {
  return isFontScaleFrom(fontScale, LARGE_FONT_SCALE);
}

export function isStationsHeaderStacked(fontScale: number): boolean {
  return isFontScaleFrom(fontScale, STATIONS_HEADER_STACK_SCALE);
}

/** True while the system font scale has reached `threshold`. */
export function useIsFontScaleFrom(threshold: number): boolean {
  return isFontScaleFrom(useWindowDimensions().fontScale, threshold);
}

/** True while the user's system font size is large enough that rows must stack. */
export function useIsLargeFont(): boolean {
  return isLargeFont(useWindowDimensions().fontScale);
}

/** True while the place text and the location button of the stations header must stack. */
export function useIsStationsHeaderStacked(): boolean {
  return isStationsHeaderStacked(useWindowDimensions().fontScale);
}
