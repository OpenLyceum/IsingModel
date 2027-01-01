import { describe, expect, it } from "vitest";
import { NeighborsModel } from "../../../src/neighbors/model/NeighborsModel.js";

describe("NeighborsModel", () => {
  it("counts a checked prediction once and shows the right verdict", () => {
    const model = new NeighborsModel();
    model.check();
    expect(model.checkedProperty.value).toBe(false);
    model.predictionProperty.value = model.energyChange as -8 | -4 | 0 | 4 | 8;
    model.check();
    model.check();
    expect(model.correctCountProperty.value).toBe(1);
    expect(model.checkedCountProperty.value).toBe(1);
    model.moveSelection(0, 1);
    expect(model.checkedProperty.value).toBe(false);
    expect(model.predictionProperty.value).toBeNull();
    model.predictionProperty.value = model.energyChange === 8 ? 4 : 8;
    model.check();
    expect(model.correctCountProperty.value).toBe(1);
    expect(model.checkedCountProperty.value).toBe(2);
  });

  it("reverses the energy change when the spin is flipped", () => {
    const model = new NeighborsModel();
    const change = model.energyChange;
    const energy = model.lattice.energy;
    model.flip();
    expect(model.lattice.energy).toBe(energy + change);
    expect(model.energyChange + change).toBe(0);
  });

  it("splits the energy change into the bonds before and after", () => {
    const model = new NeighborsModel();
    const before = model.bondEnergy;
    const change = model.energyChange;
    model.flip();
    expect(model.bondEnergy - before).toBe(change);
  });

  it("applies the Metropolis rule", () => {
    const model = new NeighborsModel();
    model.lattice.align();
    model.temperatureProperty.value = 4;
    expect(model.acceptanceProbability).toBeCloseTo(Math.exp(-2), 12);
    model.flip();
    expect(model.acceptanceProbability).toBe(1);
  });

  it("starts over with a lattice of the chosen size", () => {
    const model = new NeighborsModel();
    model.predictionProperty.value = 0;
    model.check();
    for (const [size, selection] of [
      [16, 119],
      [8, 27],
    ] as const) {
      model.sizeProperty.value = size;
      expect(model.lattice.size).toBe(size);
      expect(model.selectedSiteProperty.value).toBe(selection);
      expect(model.checkedProperty.value).toBe(false);
    }
    expect(model.checkedCountProperty.value).toBe(1);
    model.reset();
    expect(model.lattice.size).toBe(6);
  });

  it("wraps the selection and restores everything on reset", () => {
    const model = new NeighborsModel();
    const spins = [...model.lattice.spins];
    model.select(0);
    model.moveSelection(-1, -1);
    expect(model.selectedSiteProperty.value).toBe(35);
    model.flip();
    model.sizeProperty.value = 12;
    model.randomizeSpins();
    model.temperatureProperty.value = 1;
    model.reset();
    expect([...model.lattice.spins]).toEqual(spins);
    expect(model.selectedSiteProperty.value).toBe(14);
    expect(model.temperatureProperty.value).toBe(2.5);
  });
});
