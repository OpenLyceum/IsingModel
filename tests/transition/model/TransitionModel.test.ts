import { describe, expect, it } from "vitest";
import { spontaneousMagnetization } from "../../../src/common/model/ExactIsing.js";
import type { TransitionSize } from "../../../src/IsingModelConstants.js";
import { sweepTemperatures } from "../../../src/transition/model/TemperatureSweep.js";
import { TransitionModel } from "../../../src/transition/model/TransitionModel.js";

function runSweep(model: TransitionModel, size: TransitionSize): void {
  model.sizeProperty.value = size;
  model.startSweep();
  while (model.isRunningProperty.value) {
    model.step(1 / 60);
  }
}

describe("TransitionModel", () => {
  it("visits every temperature once, hot to cold", () => {
    const wide = sweepTemperatures(64);
    expect(wide).toHaveLength(33);
    expect(wide[0]).toBe(3.2);
    expect(wide.at(-1)).toBeCloseTo(1.6, 12);
    const narrow = sweepTemperatures(128);
    expect(narrow).toHaveLength(31);
    expect(narrow[0]).toBe(2.45);
    expect(narrow.at(-1)).toBeCloseTo(2.15, 12);
  });

  it("finds a taller susceptibility peak nearer the transition on a larger lattice", () => {
    const model = new TransitionModel();
    for (let i = 0; i < 3; i++) {
      runSweep(model, 8);
      runSweep(model, 32);
    }
    const height = (size: TransitionSize) =>
      Math.max(...model.curveFor(size, "susceptibility").map((point) => point.mean));
    expect(height(32)).toBeGreaterThan(5 * height(8));
    const small = model.peakSpread(8, "susceptibility");
    const large = model.peakSpread(32, "susceptibility");
    expect(small?.min).toBeGreaterThan(large?.max ?? 0);
    expect(large?.min).toBeGreaterThanOrEqual(2.25);
    expect(large?.max).toBeLessThanOrEqual(2.45);
    const cold = model.curveFor(32, "magnetization").at(-1);
    expect(cold?.mean).toBeCloseTo(spontaneousMagnetization(1.6), 2);
    expect(cold?.standardError).not.toBeNull();
  });

  it("gives no error bar for a single sweep and discards a cancelled one", () => {
    const model = new TransitionModel();
    runSweep(model, 8);
    expect(model.curveFor(8, "heatCapacity").every((point) => point.standardError === null)).toBe(true);
    model.startSweep();
    for (let i = 0; i < 10; i++) {
      model.step(1 / 60);
    }
    model.cancelSweep();
    expect(model.completedCountProperty.value).toBe(1);
    expect(model.curveFor(8, "heatCapacity").every((point) => point.standardError === null)).toBe(true);
  });

  it("reports progress through a large sweep", () => {
    const model = new TransitionModel();
    model.sizeProperty.value = 512;
    model.startSweep();
    const sweep = model.currentSweep;
    expect(sweep?.progress).toBe(0);
    model.step(1 / 60);
    expect(sweep?.progress).toBeGreaterThan(0);
    expect(sweep?.progress).toBeLessThan(0.001);
  });

  it("judges the estimate by its band and forgets the verdict when it changes", () => {
    const model = new TransitionModel();
    model.estimateProperty.value = 2.3;
    model.uncertaintyProperty.value = 0.05;
    expect(model.checkEstimate()).toBe("tight");
    model.uncertaintyProperty.value = 0.2;
    expect(model.verdictProperty.value).toBe("none");
    expect(model.checkEstimate()).toBe("wide");
    model.estimateProperty.value = 2.6;
    expect(model.checkEstimate()).toBe("outside");
  });

  it("replays the same data after reset", () => {
    const model = new TransitionModel();
    runSweep(model, 8);
    const first = model.curveFor(8, "susceptibility");
    model.reset();
    expect(model.curveFor(8, "susceptibility")).toEqual([]);
    expect(model.canCheckProperty.value).toBe(false);
    runSweep(model, 8);
    expect(model.curveFor(8, "susceptibility")).toEqual(first);
  });
});
