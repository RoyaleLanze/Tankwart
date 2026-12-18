import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { Icon, TextInput, type TextInputProps } from "react-native-paper";

import { HelperText } from "@/components/HelperText";
import {
  ICON_BUTTON_TOUCH,
  spacing,
  TEXT_FIELD_MULTILINE_CONTENT_STYLE,
  TEXT_FIELD_STYLE,
} from "@/lib/theme";

/** Size of the icon before a hint; matches the hint text. */
const ICON_SIZE = 16;

// TTransformed: the values after validation, when the schema turns the text into other types.
export type FormTextFieldProps<T extends FieldValues, TTransformed = T> = {
  control: Control<T, unknown, TTransformed>;
  name: Path<T>;
  /** Visible label of the field, also read by the screen reader. */
  label: string;
  /** Decorative icon at the start of the field, e.g. "email-outline". */
  icon?: string;
  /** Turns a validation code from the schema into the text shown to the user (ADR 0014). */
  errorText: (message: string) => string;
  /** Hint below the field while it has no error, e.g. what the value is used for. */
  helperText?: string;
  /** Color of the hint, e.g. the warning color; the default is the neutral hint color. */
  helperColor?: string;
  /** Icon before the hint, so a warning never relies on its color alone. */
  helperIcon?: string;
  /**
   * Announces the hint when it changes, e.g. a computed value. Without it the hint is a static
   * accessibility hint of the field.
   */
  helperLive?: boolean;
  /** Spoken form of the hint when the text reads badly, e.g. "€/L"; the screen reader reads it instead. */
  helperAccessibilityLabel?: string;
  /** Called when the field gains or loses the focus, e.g. to scroll only while it is edited. */
  onFocusChange?: (isFocused: boolean) => void;
  /**
   * True for an error whose text is shown elsewhere, e.g. at a hint shared by several fields.
   * The field keeps the error outline; pass `accessibilityHint` to the field that should read it.
   */
  isErrorShownElsewhere?: (message: string) => boolean;
} & Omit<
  TextInputProps,
  "mode" | "label" | "value" | "onChangeText" | "onBlur" | "error" | "left" | "ref"
>;

/**
 * Outlined text field bound to react-hook-form. Shows the field's validation error below it
 * (design-system.md → TextField).
 */
export function FormTextField<T extends FieldValues, TTransformed = T>({
  control,
  name,
  label,
  icon,
  errorText,
  helperText,
  helperColor,
  helperIcon,
  helperLive,
  helperAccessibilityLabel,
  onFocusChange,
  isErrorShownElsewhere,
  ...inputProps
}: FormTextFieldProps<T, TTransformed>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => {
        const isElsewhere = error && isErrorShownElsewhere?.(error.message ?? "");
        const shownError = error && !isElsewhere ? errorText(error.message ?? "") : undefined;
        return (
          <View>
            <TextInput
              {...inputProps}
              // Lets react-hook-form focus the field, e.g. the first invalid one after submitting.
              ref={field.ref}
              mode="outlined"
              // A fixed height would stop a multiline field from growing; it gets a minimum instead.
              style={[inputProps.style, inputProps.multiline ? undefined : TEXT_FIELD_STYLE]}
              contentStyle={[
                inputProps.multiline ? TEXT_FIELD_MULTILINE_CONTENT_STYLE : undefined,
                inputProps.contentStyle,
              ]}
              label={label}
              // Paper's label is a separate text view; the native field needs its own name.
              accessibilityLabel={label}
              // An error replaces the hint, so TalkBack reads the error, not the stale hint.
              accessibilityHint={
                shownError ??
                inputProps.accessibilityHint ??
                (helperLive ? undefined : (helperAccessibilityLabel ?? helperText))
              }
              left={
                icon ? (
                  <TextInput.Icon
                    icon={icon}
                    style={ICON_BUTTON_TOUCH}
                    importantForAccessibility="no"
                    // Both are needed: on Android `accessible` also sets the native focusable flag.
                    accessible={false}
                    focusable={false}
                  />
                ) : undefined
              }
              value={field.value}
              onChangeText={field.onChange}
              onFocus={(event) => {
                inputProps.onFocus?.(event);
                onFocusChange?.(true);
              }}
              onBlur={() => {
                field.onBlur();
                onFocusChange?.(false);
              }}
              error={error !== undefined}
            />
            {/* Always mounted: a live region only announces changes below a node that exists. */}
            <View accessibilityLiveRegion={helperLive && !shownError ? "polite" : undefined}>
              {shownError ? (
                <HelperText type="error" accessibilityLiveRegion="polite">
                  {shownError}
                </HelperText>
              ) : helperText ? (
                <FieldHint
                  text={helperText}
                  color={helperColor}
                  icon={helperIcon}
                  accessibilityLabel={helperAccessibilityLabel}
                  isLive={helperLive}
                />
              ) : null}
            </View>
          </View>
        );
      }}
    />
  );
}

type FieldHintProps = {
  text: string;
  color?: string;
  icon?: string;
  accessibilityLabel?: string;
  isLive?: boolean;
};

/** Hint below a field. Without an icon it looks exactly like the error text that replaces it. */
function FieldHint({ text, color, icon, accessibilityLabel, isLive }: FieldHintProps) {
  // Without isLive the text is the field's accessibility hint; hide the node, so it is not read twice.
  const importance = isLive ? "auto" : "no";
  const colorStyle = color ? { color } : undefined;

  if (!icon) {
    return (
      <HelperText
        type="info"
        importantForAccessibility={importance}
        accessibilityLabel={accessibilityLabel}
        style={colorStyle}
      >
        {text}
      </HelperText>
    );
  }
  return (
    <View style={styles.hint}>
      <View style={styles.hintIcon} importantForAccessibility="no">
        <Icon source={icon} size={ICON_SIZE} color={color} />
      </View>
      <HelperText
        type="info"
        importantForAccessibility={importance}
        accessibilityLabel={accessibilityLabel}
        style={[styles.hintText, colorStyle]}
      >
        {text}
      </HelperText>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    flexDirection: "row",
    alignItems: "flex-start",
    // Same left edge as the error text, which gets it from HelperText's own horizontal padding.
    paddingLeft: spacing("space-3"),
  },
  // Lines up with the first line of the hint text, which has the same padding on top.
  hintIcon: {
    paddingTop: spacing("space-1"),
  },
  hintText: {
    flex: 1,
    paddingLeft: spacing("space-1"),
  },
});
