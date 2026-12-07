import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { ActivityIndicator, Text } from "react-native-paper";

import { radius, spacing, useAppTheme } from "@/lib/theme";

const PREVIEW_HEIGHT = 160;

type Props = {
  /** The image to show; null while the link is loading or failed. */
  uri: string | null;
  /** The link of a stored photo is being fetched. */
  isLoading: boolean;
  /** The link could not be fetched. */
  loadFailed: boolean;
  /** Makes the loaded photo tappable, e.g. to show it fullscreen. */
  onPress?: () => void;
};

/**
 * Thumbnail of the receipt photo. It also reports its own image: the spinner shows until the
 * image is drawn, and an image that cannot be loaded shows the same text as a failed link.
 * The caller sets `key={uri}`, so a new image starts in the loading state. `onPress` is only
 * active once the image is drawn.
 */
export function ReceiptPreview({ uri, isLoading, loadFailed, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [imageState, setImageState] = useState<"loading" | "loaded" | "failed">("loading");
  const failed = loadFailed || imageState === "failed";
  const loading = !failed && (isLoading || (uri !== null && imageState === "loading"));

  const canPress = onPress !== undefined && uri !== null && !failed && imageState === "loaded";
  const containerStyle = [styles.preview, { backgroundColor: colors.surfaceVariant }];

  const content = (
    <>
      {uri !== null && !failed && (
        <Image
          source={{ uri }}
          style={styles.image}
          resizeMode="contain"
          onLoadStart={() => setImageState("loading")}
          onLoad={() => setImageState("loaded")}
          onError={() => setImageState("failed")}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t("receipt.photoLabel")}
        />
      )}
      {loading && <ActivityIndicator accessibilityLabel={t("receipt.loading")} />}
      {failed && (
        <Text variant="bodyMedium" style={[styles.error, { color: colors.onSurface }]}>
          {t("receipt.loadFailed")}
        </Text>
      )}
    </>
  );

  if (onPress === undefined) return <View style={containerStyle}>{content}</View>;
  return (
    <Pressable
      disabled={!canPress}
      onPress={onPress}
      android_ripple={{ color: colors.onSurfaceVariant, foreground: true }}
      accessible={canPress}
      accessibilityRole={canPress ? "button" : undefined}
      accessibilityLabel={canPress ? t("receipt.openFullscreen") : undefined}
      style={containerStyle}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  preview: {
    height: PREVIEW_HEIGHT,
    borderRadius: radius("radius-md"),
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  error: {
    padding: spacing("space-4"),
    textAlign: "center",
  },
});
