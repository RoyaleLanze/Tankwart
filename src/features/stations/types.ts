import type { FuelType, StationPriceInput } from "./logic/cheapestStation";
import type { PlaceResult } from "./logic/placeSearch";
import type { SavingsSettings } from "./logic/savingsSettings";
import type { RadiusKm, StationSortOrder } from "./logic/sortStations";

export type { FuelType };

export type Coordinates = { lat: number; lng: number };

/** What the user searches for. The fuel type is not part of it: one request returns all three. */
export type StationSearch = { position: Coordinates; radiusKm: RadiusKm };

/**
 * A station of the list (M9). Prices in tenths of a cent per liter, null if not sold.
 * The address parts and the brand can be missing (null), the UI must handle that.
 */
export type Station = StationPriceInput & {
  name: string;
  brand: string | null;
  street: string | null;
  houseNumber: string | null;
  place: string | null;
};

/** One opening period as Tankerkönig sends it: `text` names the days ("Mo-Fr"), times are "HH:MM:SS". */
export type OpeningTime = { text: string; start: string; end: string };

/**
 * A station of the detail screen (M11): the facts of the list except the distance, plus the
 * position (for the route, #102; null if unknown) and the opening times. `wholeDay` means open around the clock;
 * then the list of times is empty.
 */
export type StationDetail = Omit<Station, "distanceMeters"> & {
  coordinates: Coordinates | null;
  openingTimes: OpeningTime[];
  /** Special times (holidays, closures) as Tankerkönig sends them; read by `currentSpecialOpeningTimes`. */
  overrides: string[];
  wholeDay: boolean;
  fetchedAt: Date;
};

/** The result of one search; `fetchedAt` is shown as "abgerufen um …" (M9, M15). */
export type StationList = { stations: Station[]; fetchedAt: Date };

/** What the chips of the list show; screen state, not server data. The savings settings are stored on the device. */
export type StationsSelection = SavingsSettings & {
  fuelType: FuelType;
  radiusKm: RadiusKm;
  sortOrder: StationSortOrder;
  /** The order "savings" counts the detour (vehicle with a consumption); else it is the price order. */
  detourIncluded: boolean;
};

/** What the place field above the stations needs; the hook owns the state, the components render it (M9). */
export type PlaceSearchModel = {
  query: string;
  onQueryChange: (text: string) => void;
  onSubmit: () => void;
  /** Why the last submit found no place to search around; null if nothing is wrong. */
  problem: "tooShort" | "notFound" | "loadError" | null;
  /** Several hits to choose from (replaces the list); null otherwise. */
  choices: readonly PlaceResult[] | null;
  onChoose: (place: PlaceResult) => void;
  onCancelChoice: () => void;
  /** The place the list is for; null while it is for the device location. */
  originLabel: string | null;
  onUseDevice: () => void;
};

/** What the distances of a stored list refer to: the searched place (null: the device) and the radius. */
export type SearchOrigin = { placeLabel: string | null; radiusKm: RadiusKm };

/** The last list that loaded, as kept on the device (M15). */
export type StoredPrices = { list: StationList; origin: SearchOrigin };
