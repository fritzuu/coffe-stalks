import { describe, expect, it } from "vitest";
import { SNAPSHOT_PLACES } from "../passport/mockData";
import {
  computeMapBounds,
  filterPlacesByStatus,
  formatCoordinates,
} from "./mapUtils";

describe("Map bookmark utilities", () => {
  it("filters places by all, visited, and wishlist status", () => {
    expect(filterPlacesByStatus(SNAPSHOT_PLACES, "all")).toHaveLength(4);
    expect(filterPlacesByStatus(SNAPSHOT_PLACES, "visited")).toHaveLength(3);
    expect(filterPlacesByStatus(SNAPSHOT_PLACES, "wishlist")).toHaveLength(1);
  });

  it("computes geographic bounding box accurately and returns null for empty list", () => {
    expect(computeMapBounds([])).toBeNull();

    const bounds = computeMapBounds(SNAPSHOT_PLACES);
    expect(bounds).not.toBeNull();
    expect(bounds?.west).toBeCloseTo(107.6094, 4);
    expect(bounds?.east).toBeCloseTo(110.8243, 4);
    expect(bounds?.south).toBeCloseTo(-7.7864, 4);
    expect(bounds?.north).toBeCloseTo(-6.9175, 4);
  });

  it("formats coordinates safely", () => {
    expect(formatCoordinates(-7.5755, 110.8243)).toBe("-7.57550, 110.82430");
    expect(formatCoordinates(Number.NaN, 110.8)).toBe("--, --");
  });
});
