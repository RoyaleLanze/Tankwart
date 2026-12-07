import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Modal, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { IconButton } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";

import { ReceiptPreview } from "./ReceiptPreview";

type Props = {
  /** The image to show; null while the link is loading or failed. */
  uri: string | null;
  isLoading: boolean;
  loadFailed: boolean;
};

/**
 * Receipt thumbnail that opens the photo fullscreen on tap (no zoom). The Modal's
 * `onRequestClose` makes the Android back button close it as well.
 */
export function ReceiptViewer({ uri, isLoading, loadFailed }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  // The Modal is its own window and reports no insets there, so they are read here.
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  return (
    <>
      <ReceiptPreview
        uri={uri}
        isLoading={isLoading}
        loadFailed={loadFailed}
        onPress={() => setOpen(true)}
      />
      <Modal
        visible={open && uri !== null}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <StatusBar style="light" />
        <View
          style={[
            styles.screen,
            {
              backgroundColor: colors.shadow,
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          {uri !== null && (
            <Image
              source={{ uri }}
              style={styles.image}
              resizeMode="contain"
              accessible
              accessibilityRole="image"
              accessibilityLabel={t("receipt.photoLabel")}
            />
          )}
          {/* Own container color: readable on the black background in light and dark mode. */}
          <IconButton
            icon="close"
            style={[styles.close, { top: insets.top + spacing("space-2") }]}
            containerColor={colors.surface}
            iconColor={colors.onSurface}
            accessibilityLabel={t("receipt.closeFullscreen")}
            onPress={() => setOpen(false)}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  image: { flex: 1 },
  // Paper's icon button is 40 dp: sized to touch-min.
  close: {
    position: "absolute",
    right: spacing("space-2"),
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
