import { useRef, useState } from "react";

import type { PlaceResult } from "../logic/placeSearch";

/**
 * The place the search is around (or null for the device). The ref holds the latest value: a
 * refresh that awaited the device must see a place chosen meanwhile, its closure still holds the
 * old render. Both are set together, like `radiusRef`.
 */
export function useChosenPlace() {
  const [place, setPlaceState] = useState<PlaceResult | null>(null);
  const placeRef = useRef<PlaceResult | null>(null);
  const setPlace = (next: PlaceResult | null) => {
    placeRef.current = next;
    setPlaceState(next);
  };
  return { place, placeRef, setPlace };
}
