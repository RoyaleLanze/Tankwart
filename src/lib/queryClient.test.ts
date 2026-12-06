import { createQueryClient } from "./queryClient";

it("does not retry queries, so an offline error shows up at once", () => {
  expect(createQueryClient().getDefaultOptions().queries?.retry).toBe(false);
});

it("runs queries and mutations once when offline instead of waiting for the network", () => {
  const defaults = createQueryClient().getDefaultOptions();
  expect(defaults.queries?.networkMode).toBe("offlineFirst");
  expect(defaults.mutations?.networkMode).toBe("offlineFirst");
});
