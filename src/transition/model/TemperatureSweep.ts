/**
 * TemperatureSweep.ts
 *
 * One independent run over a range of temperatures, hot to cold, on a lattice of
 * one size. It starts from random spins. At each temperature it discards some
 * updates, then averages |M|, M², E and E² over the rest and turns them into
 *
 *   |m| = ⟨|M|⟩/N,   χ = (⟨M²⟩ − ⟨|M|⟩²)/(N T),   C = (⟨E²⟩ − ⟨E⟩²)/(N T²).
 *
 * One update is a Metropolis sweep followed by several Wolff cluster flips, which
 * matter near the transition, where single flips forget their past slowly. While
 * measuring, the number of clusters is fixed at each temperature. Stopping once
 * enough spins had flipped would end updates more often after large clusters and
 * bias the averages.
 */

import { roundSymmetric } from "scenerystack/dot";
import { IsingLattice } from "../../common/model/IsingLattice.js";
import type { SpinRandom } from "../../common/model/SpinRandom.js";
import {
  CLUSTER_FRACTION,
  EQUILIBRATION_UPDATES,
  LARGE_EQUILIBRATION_UPDATES,
  LARGE_LATTICE_MIN_SIZE,
  LARGE_MEASUREMENT_UPDATES,
  MEASUREMENT_UPDATES,
  NARROW_SWEEP,
  NARROW_SWEEP_MIN_SIZE,
  type TransitionSize,
  WIDE_SWEEP,
} from "../../IsingModelConstants.js";

/** Quantities a sweep measures at each temperature. */
export const QUANTITIES = ["magnetization", "susceptibility", "heatCapacity"] as const;
export type Quantity = (typeof QUANTITIES)[number];

export type SweepPoint = Readonly<Record<Quantity, number>> & { readonly temperature: number };

/**
 * @internal Exported so tests can check the schedule.
 *
 * Temperatures in the order visited, each computed from its index so that none drifts.
 */
export function sweepTemperatures(size: TransitionSize): number[] {
  const { range, step } = size < NARROW_SWEEP_MIN_SIZE ? WIDE_SWEEP : NARROW_SWEEP;
  const intervals = roundSymmetric(range.getLength() / step);
  return Array.from({ length: intervals + 1 }, (_, index) => range.max - (index * range.getLength()) / intervals);
}

export class TemperatureSweep {
  public readonly size: TransitionSize;
  public readonly lattice: IsingLattice;
  /** Finished temperatures, hot to cold. */
  public readonly points: SweepPoint[] = [];

  private readonly random: SpinRandom;
  private readonly temperatures: readonly number[];
  private readonly equilibrationUpdates: number;
  private readonly measurementUpdates: number;
  private updatesAtTemperature = 0;
  /** Clusters flipped, and spins in them, since the temperature changed. */
  private clusterCount = 0;
  private clusterSpins = 0;
  private clustersPerUpdate = 1;
  private sumAbsM = 0;
  private sumM2 = 0;
  private sumE = 0;
  private sumE2 = 0;

  public constructor(size: TransitionSize, random: SpinRandom) {
    this.size = size;
    this.random = random;
    this.temperatures = sweepTemperatures(size);
    const isLarge = size >= LARGE_LATTICE_MIN_SIZE;
    this.equilibrationUpdates = isLarge ? LARGE_EQUILIBRATION_UPDATES : EQUILIBRATION_UPDATES;
    this.measurementUpdates = isLarge ? LARGE_MEASUREMENT_UPDATES : MEASUREMENT_UPDATES;
    this.lattice = new IsingLattice(size);
    this.lattice.randomize(random);
  }

  public get isComplete(): boolean {
    return this.points.length === this.temperatures.length;
  }

  /** Temperature being measured now, or the last one when complete. */
  public get temperature(): number {
    return this.temperatures[Math.min(this.points.length, this.temperatures.length - 1)] as number;
  }

  /** Share of the sweep already done, from 0 to 1. */
  public get progress(): number {
    const updates = this.equilibrationUpdates + this.measurementUpdates;
    return (this.points.length + this.updatesAtTemperature / updates) / this.temperatures.length;
  }

  /** Make one update. Returns the number of spins visited, as a measure of the work done. */
  public update(): number {
    if (this.isComplete) {
      return 0;
    }
    const { lattice, temperature } = this;
    const isEquilibrating = this.updatesAtTemperature < this.equilibrationUpdates;
    const clusterTarget = CLUSTER_FRACTION * lattice.siteCount;
    lattice.metropolisSweep(temperature, this.random);
    let flipped = 0;
    for (let i = 0; isEquilibrating ? flipped < clusterTarget : i < this.clustersPerUpdate; i++) {
      flipped += lattice.clusterFlip(temperature, this.random);
      this.clusterCount++;
    }
    this.clusterSpins += flipped;
    this.updatesAtTemperature++;
    if (isEquilibrating) {
      const meanCluster = this.clusterSpins / this.clusterCount;
      this.clustersPerUpdate = Math.max(1, roundSymmetric(clusterTarget / meanCluster));
    } else {
      this.measure();
    }
    return lattice.siteCount + flipped;
  }

  /** Temperature at which a quantity was largest in this sweep. */
  public peakTemperature(quantity: Quantity): number {
    return this.points.reduce((best, point) => (point[quantity] > best[quantity] ? point : best)).temperature;
  }

  private measure(): void {
    const m = Math.abs(this.lattice.magnetization);
    const e = this.lattice.energy;
    this.sumAbsM += m;
    this.sumM2 += m * m;
    this.sumE += e;
    this.sumE2 += e * e;
    if (this.updatesAtTemperature === this.equilibrationUpdates + this.measurementUpdates) {
      this.finishTemperature();
    }
  }

  private finishTemperature(): void {
    const { temperature, measurementUpdates } = this;
    const n = this.lattice.siteCount;
    const meanAbsM = this.sumAbsM / measurementUpdates;
    const meanE = this.sumE / measurementUpdates;
    this.points.push({
      temperature,
      magnetization: meanAbsM / n,
      susceptibility: (this.sumM2 / measurementUpdates - meanAbsM * meanAbsM) / (n * temperature),
      heatCapacity: (this.sumE2 / measurementUpdates - meanE * meanE) / (n * temperature * temperature),
    });
    this.updatesAtTemperature = 0;
    this.clusterCount = 0;
    this.clusterSpins = 0;
    this.sumAbsM = 0;
    this.sumM2 = 0;
    this.sumE = 0;
    this.sumE2 = 0;
  }
}
