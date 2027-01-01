import { describe, expect, it } from "vitest";
import { addressFromNominatim, pincodeFromNominatim } from "../geocode";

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

describe("addressFromNominatim", () => {
  it("maps house number, road and area, city, pincode and a nearby named place", () => {
    expect(
      addressFromNominatim({
        address: {
          house_number: "12",
          road: "MG Road",
          suburb: "Ashok Nagar",
          city: "Bengaluru",
          postcode: "560001",
          country_code: "in",
          amenity: "Sai Temple",
        },
      }),
    ).toEqual({
      ok: true,
      address: { pincode: "560001", line1: "12", locality: "MG Road, Ashok Nagar", city: "Bengaluru", landmark: "Sai Temple" },
    });
  });

  it("uses the area alone when no road is known, and never guesses the house", () => {
    expect(
      addressFromNominatim({
        address: { pedestrian: "Temple Lane", neighbourhood: "Old Town", town: "Mysuru", postcode: "570001", country_code: "in" },
      }),
    ).toEqual({
      ok: true,
      address: { pincode: "570001", line1: "", locality: "Temple Lane, Old Town", city: "Mysuru", landmark: "" },
    });
    expect(addressFromNominatim({ address: { suburb: "Indiranagar", postcode: "560038", country_code: "in" } })).toEqual({
      ok: true,
      address: { pincode: "560038", line1: "", locality: "Indiranagar", city: "", landmark: "" },
    });
  });

  it("passes pincode failures through", () => {
    expect(addressFromNominatim({ address: { road: "Main", country_code: "in" } })).toEqual({
      ok: false,
      reason: "no_pincode",
    });
  });
});
