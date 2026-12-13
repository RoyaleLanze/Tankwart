import { useState } from "react";

import { findPlaces } from "../api/places";
import { placeSearchOutcome, type PlaceSearchOutcome } from "../logic/placeQuery";
import type { PlaceResult } from "../logic/placeSearch";

/** `findPlaces`, but a failure to load the bundled list leaves a trace for the developer. */
function findPlacesLogged(query: string): PlaceResult[] {
  try {
    return findPlaces(query);
  } catch (error) {
    console.warn("Place list could not be loaded", error);
    throw error;
  }
}

/**
 * The place field (M9, M15): the text, and what a submit led to. Search only runs on submit,
 * never while typing. A single hit (or a pick from the choice list) goes to `onChosen`,
 * everything else stays here as `problem` or `choices`. Typing again drops an old outcome.
 * A chosen place puts its label into the field.
 * The search is synchronous, so there is no loading state; a failure to load the bundled list
 * is the problem `loadError`.
 */
export function usePlaceSearch(onChosen: (place: PlaceResult) => void) {
  const [query, setQueryState] = useState("");
  const [outcome, setOutcome] = useState<PlaceSearchOutcome | null>(null);

  const choose = (place: PlaceResult) => {
    setQueryState(place.label); // the field shows the place, not the typed text; the label finds it again
    setOutcome(null);
    onChosen(place);
  };

  return {
    query,
    setQuery: (text: string) => {
      setQueryState(text);
      setOutcome(null);
    },
    submit: () => {
      const result = placeSearchOutcome(query, findPlacesLogged);
      if (result.kind === "chosen") choose(result.place);
      else setOutcome(result);
    },
    choose,
    cancelChoice: () => setOutcome(null),
    reset: () => {
      setQueryState("");
      setOutcome(null);
    },
    problem:
      outcome && outcome.kind !== "choose" && outcome.kind !== "chosen" ? outcome.kind : null,
    choices: outcome?.kind === "choose" ? outcome.places : null,
  };
}
