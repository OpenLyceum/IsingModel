import { describe, expect, it } from "vitest";
import { CRITICAL_TEMPERATURE, spontaneousMagnetization } from "../../../src/common/model/ExactIsing.js";
import { IsingLattice } from "../../../src/common/model/IsingLattice.js";
import { SpinRandom } from "../../../src/common/model/SpinRandom.js";

/** E and M counted from scratch. */
function recount(lattice: IsingLattice): { energy: number; magnetization: number } {
  const { size, spins } = lattice;
  const at = (row: number, column: number) => spins[(row % size) * size + (column % size)] as number;
  let energy = 0;
  let magnetization = 0;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      energy -= at(row, column) * (at(row, column + 1) + at(row + 1, column));
      magnetization += at(row, column);
    }
  }
  return { energy, magnetization };
}

type Averages = { energy: number; absM: number; energySquared: number; mSquared: number };

/** Exact thermal averages of a 4 × 4 lattice from all 2¹⁶ states. */
function enumerate(temperature: number): Averages {
  const size = 4;
  let z = 0;
  const sums: Averages = { energy: 0, absM: 0, energySquared: 0, mSquared: 0 };
  const spin = (state: number, row: number, column: number) => ((state >> ((row % 4) * 4 + (column % 4))) & 1) * 2 - 1;
  for (let state = 0; state < 65536; state++) {
    let energy = 0;
    let m = 0;
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        const s = spin(state, row, column);
        energy -= s * (spin(state, row, column + 1) + spin(state, row + 1, column));
        m += s;
      }
    }
    const weight = Math.exp(-energy / temperature);
    z += weight;
    sums.energy += weight * energy;
    sums.absM += weight * Math.abs(m);
    sums.energySquared += weight * energy * energy;
    sums.mSquared += weight * m * m;
  }
  return {
    energy: sums.energy / z,
    absM: sums.absM / z,
    energySquared: sums.energySquared / z,
    mSquared: sums.mSquared / z,
  };
}

function sample(updates: number, update: (lattice: IsingLattice, random: SpinRandom) => void) {
  const random = new SpinRandom(7);
  const lattice = new IsingLattice(4);
  const sums: Averages = { energy: 0, absM: 0, energySquared: 0, mSquared: 0 };
  for (let i = 0; i < 500; i++) {
    update(lattice, random);
  }
  for (let i = 0; i < updates; i++) {
    update(lattice, random);
    sums.energy += lattice.energy / updates;
    sums.absM += Math.abs(lattice.magnetization) / updates;
    sums.energySquared += lattice.energy ** 2 / updates;
    sums.mSquared += lattice.magnetization ** 2 / updates;
  }
  return sums;
}

describe("IsingLattice", () => {
  it("wraps neighbors around the edges", () => {
    const lattice = new IsingLattice(4);
    expect(lattice.neighborsOf(0)).toEqual([12, 1, 4, 3]);
    expect(lattice.neighborsOf(15)).toEqual([11, 12, 3, 14]);
    expect(lattice.neighborsOf(5)).toEqual([1, 6, 9, 4]);
    expect(() => new IsingLattice(2)).toThrow();
  });

  it("gives the energy change that flipping really makes", () => {
    const lattice = new IsingLattice(5);
    lattice.randomize(new SpinRandom(3));
    for (let site = 0; site < lattice.siteCount; site++) {
      const before = recount(lattice).energy;
      const predicted = lattice.flipEnergyChange(site);
      expect([-8, -4, 0, 4, 8]).toContain(predicted);
      lattice.flip(site);
      expect(recount(lattice).energy - before).toBe(predicted);
    }
  });

  it("keeps energy and magnetization in step with the spins through both updates", () => {
    const random = new SpinRandom(11);
    const lattice = new IsingLattice(9);
    lattice.randomize(random);
    for (let i = 0; i < 200; i++) {
      lattice.metropolisSweep(2.3, random);
      expect({ energy: lattice.energy, magnetization: lattice.magnetization }).toEqual(recount(lattice));
      lattice.clusterFlip(2.3, random);
      expect({ energy: lattice.energy, magnetization: lattice.magnetization }).toEqual(recount(lattice));
    }
  });

  const temperature = 2.4;
  const exact = enumerate(temperature);
  const updates: [string, (lattice: IsingLattice, random: SpinRandom) => void][] = [
    ["Metropolis sweeps", (lattice, random) => lattice.metropolisSweep(temperature, random)],
    ["Wolff clusters", (lattice, random) => lattice.clusterFlip(temperature, random)],
    [
      "both together",
      (lattice, random) => {
        lattice.metropolisSweep(temperature, random);
        lattice.clusterFlip(temperature, random);
      },
    ],
  ];
  it.each(updates)("samples the exact 4 × 4 averages with %s", (_name, update) => {
    const measured = sample(200_000, update);
    expect(measured.energy / exact.energy).toBeCloseTo(1, 1.7);
    expect(measured.absM / exact.absM).toBeCloseTo(1, 1.7);
    expect(measured.energySquared / exact.energySquared).toBeCloseTo(1, 1.7);
    expect(measured.mSquared / exact.mSquared).toBeCloseTo(1, 1.7);
  });

  it("approaches the infinite-lattice magnetization below the transition", () => {
    const random = new SpinRandom(5);
    const lattice = new IsingLattice(32);
    let sum = 0;
    for (let i = 0; i < 2000; i++) {
      lattice.metropolisSweep(2, random);
      sum += i >= 200 ? lattice.absoluteMagnetizationPerSpin : 0;
    }
    expect(Math.abs(sum / 1800 - spontaneousMagnetization(2))).toBeLessThan(0.01);
  });
});

describe("exact results", () => {
  it("has the known transition temperature and magnetization", () => {
    expect(CRITICAL_TEMPERATURE).toBeCloseTo(2.269185, 6);
    expect(spontaneousMagnetization(2)).toBeCloseTo(0.9113, 4);
    expect(spontaneousMagnetization(CRITICAL_TEMPERATURE)).toBe(0);
    expect(spontaneousMagnetization(3)).toBe(0);
  });
});

describe("SpinRandom", () => {
  it("repeats its sequence for the same seed and covers [0, 1) evenly", () => {
    const random = new SpinRandom(1);
    const first = [random.nextDouble(), random.nextDouble()];
    random.setSeed(1);
    expect([random.nextDouble(), random.nextDouble()]).toEqual(first);
    const counts = new Array<number>(10).fill(0);
    for (let i = 0; i < 100_000; i++) {
      const index = random.nextIndex(10);
      counts[index] = (counts[index] as number) + 1;
    }
    for (const count of counts) {
      expect(Math.abs(count - 10_000)).toBeLessThan(500);
    }
  });
});
