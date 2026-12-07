import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Modal, StyleSheet } from "react-native";
import { IconButton } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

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
        <SafeAreaView style={[styles.screen, { backgroundColor: colors.shadow }]}>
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
            style={styles.close}
            containerColor={colors.surface}
            iconColor={colors.onSurface}
            accessibilityLabel={t("receipt.closeFullscreen")}
            onPress={() => setOpen(false)}
          />
        </SafeAreaView>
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
    top: spacing("space-2"),
    right: spacing("space-2"),
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
