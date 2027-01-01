/**
 * TemperatureSweep.ts
 *
 * One independent run over every temperature, hot to cold, on a lattice of one
 * size. It starts from random spins. At each temperature it discards some updates,
 * then averages |M|, M², E and E² over the rest and turns them into
 *
 *   |m| = ⟨|M|⟩/N,   χ = (⟨M²⟩ − ⟨|M|⟩²)/(N T),   C = (⟨E²⟩ − ⟨E⟩²)/(N T²).
 *
 * One update is a Metropolis sweep followed by a Wolff cluster flip. The cluster
 * flip matters near the transition, where single flips forget their past slowly.
 */

import { roundSymmetric } from "scenerystack/dot";
import { IsingLattice } from "../../common/model/IsingLattice.js";
import type { SpinRandom } from "../../common/model/SpinRandom.js";
import {
  EQUILIBRATION_UPDATES,
  MEASUREMENT_UPDATES,
  TEMPERATURE_STEP,
  TRANSITION_TEMPERATURE_RANGE,
  type TransitionSize,
} from "../../IsingModelConstants.js";

/** Quantities a sweep measures at each temperature. */
export const QUANTITIES = ["magnetization", "susceptibility", "heatCapacity"] as const;
export type Quantity = (typeof QUANTITIES)[number];

export type SweepPoint = Readonly<Record<Quantity, number>> & { readonly temperature: number };

const TEMPERATURE_COUNT = roundSymmetric(TRANSITION_TEMPERATURE_RANGE.getLength() / TEMPERATURE_STEP) + 1;

/**
 * @internal Exported so tests can check the schedule.
 *
 * Temperatures in the order visited, each computed from its index so that none drifts.
 */
export const SWEEP_TEMPERATURES: readonly number[] = Array.from(
  { length: TEMPERATURE_COUNT },
  (_, index) =>
    TRANSITION_TEMPERATURE_RANGE.max - (index * TRANSITION_TEMPERATURE_RANGE.getLength()) / (TEMPERATURE_COUNT - 1),
);

export class TemperatureSweep {
  public readonly size: TransitionSize;
  public readonly lattice: IsingLattice;
  /** Finished temperatures, hot to cold. */
  public readonly points: SweepPoint[] = [];

  private readonly random: SpinRandom;
  private updatesAtTemperature = 0;
  private sumAbsM = 0;
  private sumM2 = 0;
  private sumE = 0;
  private sumE2 = 0;

  public constructor(size: TransitionSize, random: SpinRandom) {
    this.size = size;
    this.random = random;
    this.lattice = new IsingLattice(size);
    this.lattice.randomize(random);
  }

  public get isComplete(): boolean {
    return this.points.length === SWEEP_TEMPERATURES.length;
  }

  /** Temperature being measured now, or the last one when complete. */
  public get temperature(): number {
    return SWEEP_TEMPERATURES[Math.min(this.points.length, SWEEP_TEMPERATURES.length - 1)] as number;
  }

  /** Make one update. Returns true if it finished a temperature. */
  public update(): boolean {
    if (this.isComplete) {
      return false;
    }
    const { lattice, temperature } = this;
    lattice.metropolisSweep(temperature, this.random);
    lattice.clusterFlip(temperature, this.random);
    this.updatesAtTemperature++;
    if (this.updatesAtTemperature <= EQUILIBRATION_UPDATES) {
      return false;
    }
    const m = Math.abs(lattice.magnetization);
    const e = lattice.energy;
    this.sumAbsM += m;
    this.sumM2 += m * m;
    this.sumE += e;
    this.sumE2 += e * e;
    if (this.updatesAtTemperature < EQUILIBRATION_UPDATES + MEASUREMENT_UPDATES) {
      return false;
    }
    this.finishTemperature(temperature);
    return true;
  }

  /** Temperature at which a quantity was largest in this sweep. */
  public peakTemperature(quantity: Quantity): number {
    return this.points.reduce((best, point) => (point[quantity] > best[quantity] ? point : best)).temperature;
  }

  private finishTemperature(temperature: number): void {
    const n = this.lattice.siteCount;
    const meanAbsM = this.sumAbsM / MEASUREMENT_UPDATES;
    const meanE = this.sumE / MEASUREMENT_UPDATES;
    this.points.push({
      temperature,
      magnetization: meanAbsM / n,
      susceptibility: (this.sumM2 / MEASUREMENT_UPDATES - meanAbsM * meanAbsM) / (n * temperature),
      heatCapacity: (this.sumE2 / MEASUREMENT_UPDATES - meanE * meanE) / (n * temperature * temperature),
    });
    this.updatesAtTemperature = 0;
    this.sumAbsM = 0;
    this.sumM2 = 0;
    this.sumE = 0;
    this.sumE2 = 0;
  }
}
