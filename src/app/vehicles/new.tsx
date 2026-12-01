import { useNavigation } from "expo-router";
import { useTranslation } from "react-i18next";

import { VehicleForm } from "@/components/VehicleForm";
import { useVehicleForm } from "@/features/vehicles/hooks/useVehicleForm";
import { useSaveVehicle } from "@/features/vehicles/hooks/useSaveVehicle";

/** Adding another vehicle (M1). The first one comes from the onboarding. */
export default function NewVehicleScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const saveVehicle = useSaveVehicle();
  const form = useVehicleForm(async (input) => {
    await saveVehicle(input);
    // The user may have gone back while saving; then this screen is closed already.
    if (navigation.isFocused()) navigation.goBack();
  });

  return <VehicleForm form={form} submitLabel={t("vehicles.create")} />;
}
