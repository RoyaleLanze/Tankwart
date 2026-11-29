// Address line of a station. Tankerkönig delivers street, house number and place separately,
// and any of them can be missing.

type AddressParts = {
  street: string | null;
  houseNumber: string | null;
  place: string | null;
};

const ADDRESS_PART_SEPARATOR = ", ";

/**
 * "Hauptstraße 12, Dortmund". Missing or blank parts are left out; a house number without a
 * street says nothing and is dropped. Null if nothing usable is left.
 */
export function formatStationAddress({ street, houseNumber, place }: AddressParts): string | null {
  const streetLine = [street, street?.trim() ? houseNumber : null]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  const parts = [streetLine, place?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(ADDRESS_PART_SEPARATOR) : null;
}
