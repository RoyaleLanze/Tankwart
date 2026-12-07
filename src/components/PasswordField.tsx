import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { FieldValues } from "react-hook-form";
import { StyleSheet } from "react-native";
import { TextInput } from "react-native-paper";

import { radius, sizes } from "@/lib/theme";

import { FormTextField, type FormTextFieldProps } from "./FormTextField";

/** Password field with a button that shows or hides the typed password (mockup 7.1). */
export function PasswordField<T extends FieldValues>(props: FormTextFieldProps<T>) {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormTextField
      icon="lock-outline"
      {...props}
      right={
        <TextInput.Icon
          icon={isVisible ? "eye-off-outline" : "eye-outline"}
          style={styles.toggle}
          onPress={() => setIsVisible((visible) => !visible)}
          accessibilityLabel={t(isVisible ? "auth.hidePassword" : "auth.showPassword")}
        />
      }
      secureTextEntry={!isVisible}
      // Tells the keyboard that a shown password is still a password, so it is not learned.
      keyboardType={isVisible ? "visible-password" : "default"}
      autoCapitalize="none"
      autoCorrect={false}
    />
  );
}

const styles = StyleSheet.create({
  // Paper's icon button is 40 dp and its hitSlop does not work on Android (see AppBar).
  toggle: {
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
