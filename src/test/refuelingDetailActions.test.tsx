import { screen } from "@testing-library/react-native";

import RefuelingDetailScreen from "@/app/refuelings/[id]/index";
import { useRefuelingDetail } from "@/features/refuelings/hooks/useRefuelingDetail";
import type { useRefuelingNotice as UseRefuelingNotice } from "@/features/refuelings/hooks/useRefuelingNotice";
import type { ListedRefueling } from "@/features/refuelings/types";
import type { Vehicle } from "@/features/vehicles/types";
import { renderWithProviders } from "@/test/renderWithProviders";

jest.mock("expo-router", () => ({
  useRouter: () => ({ navigate: jest.fn(), replace: jest.fn() }),
  useLocalSearchParams: () => ({ id: "r1" }),
}));
jest.mock("@/features/vehicles/hooks/useActiveVehicle", () => ({
  useActiveVehicle: (): Vehicle => ({
    id: "v1",
    name: "Golf",
    fuelType: "e10",
    initialOdometerKm: 50_000,
    tankCapacityMl: 50_000,
    makeModel: null,
    licensePlate: null,
    manufacturerConsumptionMlPer100Km: null,
    createdAt: "2026-01-01",
  }),
}));
jest.mock("@/features/refuelings/hooks/useRefuelingDetail", () => ({
  useRefuelingDetail: jest.fn(),
}));
jest.mock("@/features/refuelings/hooks/useRefuelingDeletion", () => ({
  useRefuelingDeletion: () => ({
    isDeleting: false,
    isDeleted: false,
    isConfirming: false,
    leave: jest.fn(),
    open: jest.fn(),
    dialogProps: () => ({
      visible: false,
      title: "",
      message: "",
      isDeleting: false,
      onConfirm: jest.fn(),
      onDismiss: jest.fn(),
    }),
  }),
}));
jest.mock("@/features/refuelings/hooks/useRefuelingNotice", () => ({
  useRefuelingNotice: (): ReturnType<typeof UseRefuelingNotice> => ({
    message: "",
    isVisible: false,
    dismiss: jest.fn(),
  }),
}));
jest.mock("@/features/refuelings/hooks/failedRefuelings", () => ({
  useFailedRefuelingActions: () => ({ resend: jest.fn(), discard: jest.fn() }),
}));
jest.mock("@/features/refuelings/hooks/useDiscardAndLeave", () => ({
  useDiscardAndLeave: () => jest.fn(),
}));

const detailMock = jest.mocked(useRefuelingDetail);

const refueling: ListedRefueling = {
  id: "r1",
  vehicleId: "v1",
  refueledOn: "2026-11-25",
  odometerKm: 52_000,
  volumeMl: 40_000,
  pricePerLiterTenthCents: 1749,
  totalCents: 6996,
  stationId: null,
  stationName: "Aral",
  stationAddress: null,
  isFullTank: true,
  previousMissed: false,
  note: null,
  createdAt: "2026-11-25T10:00:00.000Z",
  receiptPath: null,
};

function showEntry(listed: ListedRefueling) {
  detailMock.mockReturnValue({
    isLoaded: true,
    entry: { refueling: listed, month: "2026-11", distanceKm: 2000, consumption: undefined },
    insight: undefined,
    receipt: null,
    isError: false,
    refetch: jest.fn(),
  });
}

describe("RefuelingDetailScreen app bar actions", () => {
  it("offers edit and delete for a refueling that is stored", async () => {
    showEntry(refueling);
    await renderWithProviders(<RefuelingDetailScreen />);

    expect(screen.getByLabelText("Betankung bearbeiten")).toBeTruthy();
    expect(screen.getByLabelText("Betankung löschen")).toBeTruthy();
  });

  it.each(["pending", "failed"] as const)(
    "hides edit and delete while it is %s",
    async (syncState) => {
      showEntry({ ...refueling, syncState });
      await renderWithProviders(<RefuelingDetailScreen />);

      expect(screen.queryByLabelText("Betankung bearbeiten")).toBeNull();
      expect(screen.queryByLabelText("Betankung löschen")).toBeNull();
    },
  );
});
