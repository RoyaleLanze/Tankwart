import { RECEIPT_URL_TTL_SECONDS, receiptPath } from "./receiptPath";

const USER_ID = "0b1e1c52-4a52-4c1f-9a53-1a2f5c9f3d10";
const REFUELING_ID = "7d6c1f0e-2b7a-4f0a-8d44-5b1a2c3d4e5f";

describe("receiptPath", () => {
  it("builds <userId>/<refuelingId>.jpg, one level deep", () => {
    expect(receiptPath(USER_ID, REFUELING_ID)).toBe(`${USER_ID}/${REFUELING_ID}.jpg`);
  });

  it("matches the shape the database CHECK and the Storage policy accept", () => {
    const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    expect(receiptPath(USER_ID, REFUELING_ID)).toMatch(new RegExp(`^${uuid}/${uuid}\\.jpg$`));
  });

  it("depends only on user and refueling, so a replacement overwrites the same name", () => {
    expect(receiptPath("u1", "r1")).toBe("u1/r1.jpg");
    expect(receiptPath("u1", "r2")).toBe("u1/r2.jpg");
    expect(receiptPath("u2", "r1")).toBe("u2/r1.jpg");
  });

  it("keeps the signed link short", () => {
    expect(RECEIPT_URL_TTL_SECONDS).toBeLessThanOrEqual(60);
  });
});
