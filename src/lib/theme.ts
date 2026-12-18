// Paper themes built from docs/design/tokens.json, the single source for design values (ADR 0013).
import type { TextStyle, ViewStyle } from "react-native";
import {
  configureFonts,
  MD3DarkTheme,
  MD3LightTheme,
  useTheme,
  type MD3Theme,
} from "react-native-paper";

import tokens from "../../docs/design/tokens.json";
import { mixColors } from "./color";

type Mode = "light" | "dark";
type FontStyle = MD3Theme["fonts"]["bodyLarge"];

function color(name: string, mode: Mode): string {
  const token = tokens.color.tokens.find((t) => t.name === name);
  if (!token) throw new Error(`Unknown color token: ${name}`);
  return token.value[mode];
}

function px(value: string): number {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) throw new Error(`Token value is not a number: ${value}`);
  return number;
}

// JSON imports type token names as plain strings, so the names are listed here to make
// typos a type error. The values still come only from tokens.json, and both lists must
// match exactly, so a token added to the JSON fails at startup until it is listed here.
function scale<const Name extends string>(
  group: { tokens: { name: string; value: string }[] },
  names: readonly Name[],
): (name: Name) => number {
  const listed: readonly string[] = names;
  const jsonNames = group.tokens.map((t) => t.name);
  const mismatch = [
    ...jsonNames.filter((n) => !listed.includes(n)),
    ...listed.filter((n) => !jsonNames.includes(n)),
  ];
  if (mismatch.length > 0) throw new Error(`Scale tokens out of sync: ${mismatch.join(", ")}`);

  const values = new Map(group.tokens.map((t) => [t.name, px(t.value)]));
  return (name) => {
    const value = values.get(name);
    if (value === undefined) throw new Error(`Unknown scale token: ${name}`);
    return value;
  };
}

/** Spacing, radii and component sizes in dp, e.g. `spacing("space-4")` = 16. */
export const spacing = scale(tokens.spacing, [
  "space-1",
  "space-2",
  "space-3",
  "space-4",
  "space-6",
  "space-8",
]);
export const radius = scale(tokens.radius, [
  "radius-xs",
  "radius-sm",
  "radius-md",
  "radius-lg",
  "radius-xl",
  "radius-full",
]);
export const sizes = scale(tokens.size, [
  "touch-min",
  "top-app-bar",
  "navigation-bar",
  "fab",
  "text-field",
]);

/** Distance of the extended FAB to the edges of its screen (RefuelingFab). */
export const FAB_MARGIN = spacing("space-4");

/** design-system.md: scrolling content keeps the FAB and its margins free, so the FAB hides nothing. */
export const LIST_BOTTOM_PADDING = sizes("fab") + 2 * FAB_MARGIN;

// Offsets of a snackbar from the bottom of the screen. Paper adds the safe area and its own 8 dp
// margin, so the offsets only count the parts of the screen the snackbar must not cover.
/** On screens with the navigation bar and no FAB. */
export const SNACKBAR_ABOVE_NAVIGATION_BAR = sizes("navigation-bar");
/** Right above the FAB, so it covers neither the FAB nor the first rows behind it. */
export const SNACKBAR_ABOVE_FAB = SNACKBAR_ABOVE_NAVIGATION_BAR + FAB_MARGIN + sizes("fab");

/** A message above a fixed full-width button at the bottom of a screen must not cover it. */
export const ABOVE_FIXED_BUTTON_OFFSET = sizes("touch-min") + 2 * spacing("space-4");

/** Material 3 standard icon size in dp. */
export const ICON_SIZE = 24;

/** Small icon next to body-small text, e.g. before a hint or in a badge. */
export const ICON_SIZE_SMALL = 16;

/** Opacity of the Material 3 state layer while a target is pressed. */
export const PRESSED_STATE_LAYER_OPACITY = 0.12;

/** Icon of the full-screen states (loading failed, nothing there). */
export const ICON_SIZE_LARGE = 48;

/**
 * Paper's icon button is 40 dp and its hitSlop does not work on Android (the button clips its
 * content), so the button itself is sized to touch-min. Paper's default margin is dropped.
 */
export const ICON_BUTTON_TOUCH: ViewStyle = {
  margin: 0,
  width: sizes("touch-min"),
  height: sizes("touch-min"),
  borderRadius: radius("radius-full"),
};

/** Paper's default margin around an icon button, for places that rely on it. */
export const PAPER_ICON_BUTTON_MARGIN = 6;

/** Vertical hit slop that grows a touch area of `paperHeight` dp to touch-min. */
function touchMinHitSlop(paperHeight: number) {
  const slop = (sizes("touch-min") - paperHeight) / 2;
  return { top: slop, bottom: slop };
}

// Paper's M3 chips are 32 dp high.
export const CHIP_HEIGHT = 32;
export const CHIP_HIT_SLOP = touchMinHitSlop(CHIP_HEIGHT);
/** Paper draws chip icons (check mark, dropdown arrow) at 18 dp. */
export const CHIP_ICON_SIZE = 18;
export const CHIP_BORDER_WIDTH = 1;
/**
 * Space a chip with a touch-min high touch area (FilterChipButton, VehicleChip) takes above and
 * below its visible surface. A chip row subtracts it from its padding to keep the old look.
 */
export const CHIP_TOUCH_INSET = (sizes("touch-min") - CHIP_HEIGHT) / 2;

// Paper's segment pressable is 2 * 9 dp padding + one label line: about 36 dp at font scale 0.9
// (measured), a little more at 1.0. The slop is sized for the smaller one; the segment clips it.
const PAPER_SEGMENT_HEIGHT = 36;
export const SEGMENT_HIT_SLOP = touchMinHitSlop(PAPER_SEGMENT_HEIGHT);

// Family names and weights as embedded by the expo-font plugin in app.json.
const FONT_FAMILIES: Record<string, string> = { display: "Manrope", sans: "Inter" };
const FONT_WEIGHTS: Record<number, FontStyle["fontWeight"]> = {
  400: "400",
  600: "600",
  700: "700",
};

function lookup<T>(table: Record<string | number, T>, key: string | number, kind: string): T {
  const value = table[key];
  if (value === undefined) throw new Error(`Unsupported ${kind}: ${key}`);
  return value;
}

/** Text style of a type token from tokens.json, e.g. `typeStyle("price-lg")`. */
export function typeStyle(name: string): FontStyle {
  for (const group of tokens.type.groups) {
    const style = group.styles.find((s) => s.name === name);
    if (style) {
      return {
        fontFamily: lookup(FONT_FAMILIES, group.family, "font family"),
        fontWeight: lookup(FONT_WEIGHTS, style.fontWeight, "font weight"),
        fontSize: px(style.fontSize),
        lineHeight: px(style.lineHeight),
        letterSpacing: style.letterSpacing ? px(style.letterSpacing) : 0,
      };
    }
  }
  throw new Error(`Unknown type token: ${name}`);
}

// Inter for every Paper variant, then the variants the design defines explicitly.
// Every variant Paper renders with weight 500 is mapped too, because only 400, 600 and 700 are embedded.
const baseFonts = configureFonts({ config: { fontFamily: FONT_FAMILIES.sans } });
const fonts = {
  ...baseFonts,
  displayMedium: typeStyle("display-value"),
  headlineMedium: typeStyle("headline-md"),
  titleLarge: typeStyle("title-lg"),
  titleMedium: typeStyle("title-md"),
  titleSmall: typeStyle("label-lg"),
  bodyLarge: typeStyle("body-lg"),
  bodyMedium: typeStyle("body-md"),
  labelLarge: typeStyle("label-lg"),
  labelMedium: typeStyle("label-sm"),
  labelSmall: typeStyle("label-sm"),
};

// Opacity of primary over surface per elevation level, as in Material 3's tonal elevation
// (https://m3.material.io/styles/elevation/applying-elevation). Paper reads levels 1–5
// for menus, dialogs, the navigation bar etc. Level 1 is not tinted: Paper's default Card and
// Surface use it, the design wants cards on plain surface, and on-surface-variant text would
// drop below 4.5:1 contrast on a tinted card.
const ELEVATION_TINT_OPACITY = {
  level2: 0.08,
  level3: 0.11,
  level4: 0.12,
  level5: 0.14,
} as const;

function buildTheme(mode: Mode) {
  const base = mode === "light" ? MD3LightTheme : MD3DarkTheme;
  const c = (name: string) => color(name, mode);
  const tint = (opacity: number) => mixColors(c("surface"), c("primary"), opacity);
  return {
    ...base,
    fonts,
    colors: {
      ...base.colors,
      primary: c("primary"),
      onPrimary: c("on-primary"),
      primaryContainer: c("primary-container"),
      onPrimaryContainer: c("on-primary-container"),
      // Paper uses secondaryContainer for the active navigation indicator; the design wants primary-container.
      secondary: c("primary"),
      onSecondary: c("on-primary"),
      secondaryContainer: c("primary-container"),
      onSecondaryContainer: c("on-primary-container"),
      tertiary: c("accent"),
      onTertiary: c("on-accent"),
      tertiaryContainer: c("accent"),
      onTertiaryContainer: c("on-accent"),
      background: c("background"),
      onBackground: c("on-surface"),
      surface: c("surface"),
      onSurface: c("on-surface"),
      surfaceVariant: c("surface-variant"),
      onSurfaceVariant: c("on-surface-variant"),
      // Tonal elevation tinted from our primary instead of Paper's purple baseline (ADR 0013).
      elevation: {
        level0: "transparent",
        level1: c("surface"),
        level2: tint(ELEVATION_TINT_OPACITY.level2),
        level3: tint(ELEVATION_TINT_OPACITY.level3),
        level4: tint(ELEVATION_TINT_OPACITY.level4),
        level5: tint(ELEVATION_TINT_OPACITY.level5),
      },
      inverseSurface: c("on-surface"),
      inverseOnSurface: c("surface"),
      inversePrimary: c("primary-container"),
      outline: c("outline-strong"),
      outlineVariant: c("outline"),
      error: c("error"),
      onError: c("on-error"),
      errorContainer: c("error-container"),
      onErrorContainer: c("on-error-container"),
      scrim: c("scrim"),
      backdrop: c("scrim"),
      // App-specific colors beyond Material 3.
      accent: c("accent"),
      onAccent: c("on-accent"),
      price: c("price"),
      success: c("success"),
      successStrong: c("success-strong"),
      successContainer: c("success-container"),
      onSuccessContainer: c("on-success-container"),
      warning: c("warning"),
      warningStrong: c("warning-strong"),
      warningContainer: c("warning-container"),
      onWarningContainer: c("on-warning-container"),
    },
  };
}

export const lightTheme = buildTheme("light");
export const darkTheme = buildTheme("dark");
export type AppTheme = typeof lightTheme;

/** Typed access to the theme, including the app-specific colors. */
export const useAppTheme = () => useTheme<AppTheme>();

/** Android elevation for cards (token elevation-1: a subtle shadow). */
const CARD_ELEVATION = 1;

/**
 * Surface of tiles and cards: `surface` with elevation-1 and radius-lg, so they stand out from
 * `background` and share one corner radius.
 * Dark mode has no shadow (token elevation-1 is "none"); the surface tone already differs there.
 */
export function cardSurface(theme: AppTheme): ViewStyle {
  return {
    backgroundColor: theme.colors.surface,
    borderRadius: radius("radius-lg"),
    elevation: theme.dark ? 0 : CARD_ELEVATION,
  };
}

/** Paper draws the outline of an outlined input this far below the top edge, for the label. Not exported by Paper. */
export const PAPER_OUTLINE_OFFSET = 6;
/** Paper adds this padding above the inner input of a labeled outlined field. Not exported by Paper. */
const PAPER_LABEL_PADDING = 8;

/**
 * Height of the inner input that makes the visible outline text-field high: Paper's whole
 * component is outline + offset tall, and the input sits below the label padding.
 */
const TEXT_FIELD_INPUT_HEIGHT = sizes("text-field") + PAPER_OUTLINE_OFFSET - PAPER_LABEL_PADDING;

/** Style of a single-line outlined TextInput: the outline is exactly 56 dp high (design-system.md). */
export const TEXT_FIELD_STYLE: TextStyle = { height: TEXT_FIELD_INPUT_HEIGHT };

/** For a multiline field, which must keep growing: the input is at least as high, but not fixed. */
export const TEXT_FIELD_MULTILINE_CONTENT_STYLE: TextStyle = { minHeight: TEXT_FIELD_INPUT_HEIGHT };
