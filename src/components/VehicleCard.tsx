import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Avatar, Card, IconButton, Menu } from "react-native-paper";

import { MenuRow } from "@/components/MenuRow";
import { StatusBadge } from "@/components/StatusBadge";
import { WrappingButton } from "@/components/WrappingButton";
import { FUEL_TYPE_LABELS } from "@/features/vehicles/messages";
import type { VehicleFiguresState } from "@/features/vehicles/logic/vehicleFigures";
import type { Vehicle } from "@/features/vehicles/types";
import { joinDetails } from "@/lib/format";
import { radius, sizes, spacing, useAppTheme } from "@/lib/theme";
import { useCloseOnBack } from "@/lib/useCloseOnBack";

import { VehicleCardFigures } from "./VehicleCardFigures";

type Props = {
  vehicle: Vehicle;
  /** The vehicle all screens refer to (M2): marked with a badge and a border, no switch button. */
  isActive: boolean;
  onSetActive: () => void;
  figures: VehicleFiguresState;
  onRetryFigures: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const AVATAR_SIZE = 44;
const ACTIVE_BORDER_WIDTH = 2;

/** One vehicle in the list (mockup 7.10): name, plate, fuel, key figures, actions in the ⋮ menu. */
export function VehicleCard({
  vehicle,
  isActive,
  onSetActive,
  figures,
  onRetryFigures,
  onEdit,
  onDelete,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  useCloseOnBack(isMenuOpen, closeMenu);
  // "WES-GT 740 · Diesel", or only the fuel when there is no plate.
  const details = joinDetails([vehicle.licensePlate, FUEL_TYPE_LABELS[vehicle.fuelType]]);

  function select(action: () => void) {
    setIsMenuOpen(false);
    action();
  }

  return (
    // The border is always there (transparent when inactive), so switching shifts no content.
    <Card
      mode="elevated"
      style={[styles.card, { borderColor: isActive ? colors.primary : "transparent" }]}
    >
      <Card.Title
        title={vehicle.name}
        titleVariant="titleMedium"
        // Large font sizes wrap instead of cutting off the fuel type.
        titleNumberOfLines={2}
        subtitleNumberOfLines={2}
        subtitle={details}
        subtitleStyle={{ color: colors.onSurfaceVariant }}
        left={() => (
          <Avatar.Icon
            icon="car-outline"
            size={AVATAR_SIZE}
            color={colors.onSurface}
            style={{ backgroundColor: colors.surfaceVariant }}
            importantForAccessibility="no-hide-descendants"
          />
        )}
        leftStyle={styles.avatar}
        right={() => (
          <Menu
            visible={isMenuOpen}
            onDismiss={closeMenu}
            // Paper's default is English; TalkBack reads it on Android.
            overlayAccessibilityLabel={t("vehicles.closeMenu")}
            anchor={
              <IconButton
                icon="dots-vertical"
                onPress={() => setIsMenuOpen(true)}
                accessibilityLabel={t("vehicles.options", { name: vehicle.name })}
                accessibilityState={{ expanded: isMenuOpen }}
                style={styles.menuButton}
              />
            }
          >
            <MenuRow
              icon="pencil-outline"
              title={t("common.edit")}
              onPress={() => select(onEdit)}
            />
            {/* Only the icon is red: the menu is tinted (ADR 0013), so red text would stay
                below 4.5:1 in dark mode, while icons need only 3:1. */}
            <MenuRow
              icon="delete-outline"
              iconColor={colors.error}
              title={t("common.delete")}
              onPress={() => select(onDelete)}
            />
          </Menu>
        )}
      />
      <Card.Content style={styles.content}>
        {isActive ? (
          // One element for TalkBack, so "Aktiv" is read together with the vehicle name.
          <View
            accessible
            accessibilityLabel={t("vehicles.activeFor", { name: vehicle.name })}
            style={styles.activeStatus}
          >
            <StatusBadge icon="check-circle-outline" label={t("vehicles.active")} tone="success" />
          </View>
        ) : (
          <WrappingButton
            mode="tonal"
            label={t("vehicles.setActive")}
            accessibilityLabel={t("vehicles.setActiveFor", { name: vehicle.name })}
            onPress={onSetActive}
            style={styles.setActive}
          />
        )}
        <VehicleCardFigures state={figures} onRetry={onRetryFigures} />
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius("radius-lg"),
    borderWidth: ACTIVE_BORDER_WIDTH,
  },
  content: {
    gap: spacing("space-3"),
    paddingBottom: spacing("space-4"),
  },
  setActive: { alignSelf: "flex-start" },
  // As tall as the 48 dp switch button, so the card keeps its height when the active one changes.
  activeStatus: {
    alignSelf: "flex-start",
    minHeight: sizes("touch-min"),
    justifyContent: "center",
  },
  // Paper reserves 40 dp for the left element; the mockup's avatar is 44 dp.
  avatar: {
    width: AVATAR_SIZE,
  },
  // Paper's icon button is 40 dp. Its hitSlop does not work on Android, because the button
  // clips its content (overflow hidden), so the button itself gets touch-min (tested on device).
  menuButton: {
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
