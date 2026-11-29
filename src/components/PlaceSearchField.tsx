import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { TextInput } from "react-native-paper";

import { radius, sizes } from "@/lib/theme";

/** What the place field needs from the screen; the text lives in the hook, so it survives loading. */
export type PlaceSearchProps = {
  query: string;
  onQueryChange: (query: string) => void;
  /** Search the typed place. Only called on submit (keyboard or icon), never while typing. */
  onSubmit: () => void;
};

type Props = PlaceSearchProps & {
  /** Marks the field as not matching (place not found); the message itself is shown by the screen. */
  invalid?: boolean;
};

/** "Ort oder PLZ" with a search icon: the way to a list without the device location (M9, M15). */
export function PlaceSearchField({ query, onQueryChange, onSubmit, invalid = false }: Props) {
  const { t } = useTranslation();
  const label = t("stations.place.label");
  return (
    <View style={styles.field}>
      <TextInput
        mode="outlined"
        label={label}
        accessibilityLabel={label}
        value={query}
        onChangeText={onQueryChange}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCapitalize="words"
        autoCorrect={false}
        error={invalid}
        right={
          <TextInput.Icon
            icon="magnify"
            onPress={onSubmit}
            style={styles.searchIcon}
            accessibilityLabel={t("stations.place.search")}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { alignSelf: "stretch" },
  // Paper's icon button is 40 dp and its hitSlop does not work on Android (see VehicleCard).
  searchIcon: {
    margin: 0,
    width: sizes("touch-min"),
    height: sizes("touch-min"),
    borderRadius: radius("radius-full"),
  },
});
