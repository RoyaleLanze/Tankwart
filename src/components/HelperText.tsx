import { HelperText as PaperHelperText } from "react-native-paper";
import type { ComponentProps } from "react";

/** React Native: a `maxFontSizeMultiplier` of 0 means "no limit". */
const NO_FONT_SCALE_LIMIT = 0;

/**
 * Paper's HelperText with the font scale left unlimited. Paper caps it at 1.5, but on Android the
 * line height is not capped with it, so at a system font scale of 2.0 the text stayed small in
 * far too tall lines. Without the cap, text and line height grow together.
 */
export function HelperText(props: ComponentProps<typeof PaperHelperText>) {
  return <PaperHelperText maxFontSizeMultiplier={NO_FONT_SCALE_LIMIT} {...props} />;
}
