import { describe, expect, it } from "vitest";
import { pincodeFromNominatim } from "../geocode";

describe("pincodeFromNominatim", () => {
  it("returns the pincode for an Indian address", () => {
    expect(pincodeFromNominatim({ address: { postcode: "560001", country_code: "in" } })).toEqual({
      ok: true,
      pincode: "560001",
    });
  });

  it("removes spaces from the postcode", () => {
    expect(pincodeFromNominatim({ address: { postcode: "560 001", country_code: "in" } })).toEqual({
      ok: true,
      pincode: "560001",
    });
  });

  it("rejects locations outside India", () => {
    expect(pincodeFromNominatim({ address: { postcode: "10001", country_code: "us" } })).toEqual({
      ok: false,
      reason: "outside_india",
    });
    expect(pincodeFromNominatim({})).toEqual({ ok: false, reason: "outside_india" });
  });

  it("reports a missing or malformed pincode", () => {
    expect(pincodeFromNominatim({ address: { country_code: "in" } })).toEqual({ ok: false, reason: "no_pincode" });
    expect(pincodeFromNominatim({ address: { postcode: "012345", country_code: "in" } })).toEqual({
      ok: false,
      reason: "no_pincode",
    });
    expect(pincodeFromNominatim({ address: { postcode: "5600011", country_code: "in" } })).toEqual({
      ok: false,
      reason: "no_pincode",
    });
  });
});
