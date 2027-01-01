import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { DomainsModel } from "../../../src/domains/model/DomainsModel.js";

describe("DomainsModel", () => {
  it("sweeps only while playing, at the selected speed", () => {
    const model = new DomainsModel();
    model.step(1 / 10);
    expect(model.timer.timeProperty.value).toBe(0);
    model.timer.isPlayingProperty.value = true;
    for (let i = 0; i < 10; i++) {
      model.step(1 / 10);
    }
    expect(model.timer.timeProperty.value).toBeGreaterThanOrEqual(29);
    expect(model.timer.timeProperty.value).toBeLessThanOrEqual(30);
  });

  it("caps the work of a slow frame", () => {
    const model = new DomainsModel();
    model.timer.isPlayingProperty.value = true;
    model.timer.timeSpeedProperty.value = TimeSpeed.FAST;
    model.step(2);
    expect(model.timer.timeProperty.value).toBe(8);
    model.sizeProperty.value = 512;
    model.step(2);
    expect(model.timer.timeProperty.value).toBe(1);
  });

  it("spreads the largest sweep over several frames and completes it on a step", () => {
    const model = new DomainsModel();
    model.sizeProperty.value = 1024;
    model.timer.isPlayingProperty.value = true;
    model.step(1);
    model.step(1);
    expect(model.timer.timeProperty.value).toBe(0);
    model.step(1);
    expect(model.timer.timeProperty.value).toBe(1);
    expect(model.sweepsAtTemperatureProperty.value).toBe(1);
    model.step(1);
    model.timer.isPlayingProperty.value = false;
    model.step(1);
    expect(model.timer.timeProperty.value).toBe(1);
    model.makeSweeps(1);
    expect(model.timer.timeProperty.value).toBe(2);
  });

  it("averages |m| only after enough sweeps at one temperature", () => {
    const model = new DomainsModel();
    model.sizeProperty.value = 32;
    model.restart(false);
    model.temperatureProperty.value = 2;
    model.makeSweeps(499);
    expect(model.steadyMagnetization).toBeNull();
    model.makeSweeps(101);
    expect(model.steadyMagnetization as number).toBeCloseTo(0.911, 1);
    model.temperatureProperty.value = 4;
    expect(model.steadyMagnetization).toBeNull();
    model.makeSweeps(1000);
    expect(model.steadyMagnetization as number).toBeLessThan(0.15);
  });

  it("limits the history to its window", () => {
    const model = new DomainsModel();
    model.sizeProperty.value = 32;
    model.makeSweeps(2500);
    expect(model.history[0]?.sweep).toBe(500);
    expect(model.history.at(-1)?.sweep).toBe(2500);
  });

  it("reports a cold lattice that is still split into domains", () => {
    const model = new DomainsModel();
    model.sizeProperty.value = 32;
    const { lattice } = model;
    for (let site = 0; site < lattice.siteCount; site++) {
      const up = site % lattice.size < lattice.size / 2;
      if ((lattice.spins[site] === 1) !== up) {
        lattice.flip(site);
      }
    }
    model.temperatureProperty.value = 0.5;
    model.makeSweeps(1023);
    expect(model.isStuckInDomains).toBe(false);
    model.makeSweeps(1);
    expect(model.isStuckInDomains).toBe(true);
  });

  it("keeps the latest three snapshots as copies", () => {
    const model = new DomainsModel();
    const first = model.takeSnapshot();
    const spins = [...first.spins];
    model.makeSweeps(5);
    expect([...first.spins]).toEqual(spins);
    model.takeSnapshot();
    model.takeSnapshot();
    model.takeSnapshot();
    expect(model.snapshots.length).toBe(3);
    expect(model.snapshots).not.toContain(first);
  });

  it("replays the same session after reset", () => {
    const model = new DomainsModel();
    const initial = [...model.lattice.spins];
    model.sizeProperty.value = 256;
    model.takeSnapshot();
    model.makeSweeps(3);
    model.reset();
    expect([...model.lattice.spins]).toEqual(initial);
    expect(model.snapshots.length).toBe(0);
    expect(model.history.length).toBe(1);
  });
});
