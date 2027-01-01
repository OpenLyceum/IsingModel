/**
 * TransitionModel.ts
 *
 * Runs temperature sweeps for several lattice sizes, averages repeated sweeps and
 * records the student's estimate of the transition temperature. The spread between
 * repeated, independent sweeps is the measure of uncertainty.
 */

import { BooleanProperty, DerivedProperty, Emitter, NumberProperty, StringUnionProperty } from "scenerystack/axon";
import type { TModel } from "scenerystack/joist";
import { CRITICAL_TEMPERATURE } from "../../common/model/ExactIsing.js";
import type { IsingLattice } from "../../common/model/IsingLattice.js";
import { SpinRandom } from "../../common/model/SpinRandom.js";
import {
  ESTIMATE_DEFAULT,
  ESTIMATE_RANGE,
  MAX_SWEEPS_PER_SIZE,
  MAX_UPDATES_PER_FRAME,
  SPIN_FLIPS_PER_FRAME,
  TIGHT_UNCERTAINTY,
  TRANSITION_SEED,
  TRANSITION_SIZE_DEFAULT,
  TRANSITION_SIZES,
  type TransitionSize,
  UNCERTAINTY_DEFAULT,
  UNCERTAINTY_RANGE,
} from "../../IsingModelConstants.js";
import { QUANTITIES, type Quantity, type SweepPoint, TemperatureSweep } from "./TemperatureSweep.js";

/** Mean over the repeated sweeps that have reached a temperature. */
export type CurvePoint = {
  readonly temperature: number;
  readonly mean: number;
  /** Standard error of the mean, or null with a single sweep. */
  readonly standardError: number | null;
};

export type EstimateVerdict = "none" | "tight" | "wide" | "outside";

/** Lowest and highest peak temperature among completed sweeps. */
export type PeakSpread = { readonly min: number; readonly max: number };

export class TransitionModel implements TModel {
  public readonly sizeProperty = new NumberProperty(TRANSITION_SIZE_DEFAULT, { validValues: [...TRANSITION_SIZES] });
  public readonly quantityProperty = new StringUnionProperty<Quantity>("magnetization", { validValues: QUANTITIES });
  /** Divide each susceptibility or heat-capacity curve by its own peak. */
  public readonly scalePeaksProperty = new BooleanProperty(false);
  public readonly isRunningProperty = new BooleanProperty(false);
  /** Number of sweeps completed for all sizes together. */
  public readonly completedCountProperty = new NumberProperty(0);
  public readonly estimateProperty = new NumberProperty(ESTIMATE_DEFAULT, { range: ESTIMATE_RANGE });
  public readonly uncertaintyProperty = new NumberProperty(UNCERTAINTY_DEFAULT, { range: UNCERTAINTY_RANGE });
  public readonly verdictProperty = new StringUnionProperty<EstimateVerdict>("none", {
    validValues: ["none", "tight", "wide", "outside"],
  });
  /** Whether an estimate has ever been checked, which unlocks the exact result. */
  public readonly hasCheckedProperty = new BooleanProperty(false);
  public readonly showExactProperty = new BooleanProperty(false);
  /** An estimate needs data behind it. */
  public readonly canCheckProperty = new DerivedProperty([this.completedCountProperty], (count) => count > 0);
  /** Fires when points are added or removed. */
  public readonly dataChangedEmitter = new Emitter();
  /** Fires on every frame that updates the running lattice. */
  public readonly latticeChangedEmitter = new Emitter();
  /** Fires when a sweep finishes, after the counts are up to date. */
  public readonly sweepCompletedEmitter = new Emitter<[TemperatureSweep]>({
    parameters: [{ valueType: TemperatureSweep }],
  });

  private readonly random = new SpinRandom(TRANSITION_SEED);
  private readonly completedSweeps = new Map<TransitionSize, TemperatureSweep[]>();
  private runningSweep: TemperatureSweep | null = null;
  private lastSweep: TemperatureSweep | null = null;

  public constructor() {
    const clearVerdict = () => this.verdictProperty.reset();
    this.estimateProperty.lazyLink(clearVerdict);
    this.uncertaintyProperty.lazyLink(clearVerdict);
  }

  /** The sweep in progress, or null. */
  public get currentSweep(): TemperatureSweep | null {
    return this.runningSweep;
  }

  /** The lattice being swept, or the one left by the last sweep to finish. */
  public get displayedLattice(): IsingLattice | null {
    return (this.runningSweep ?? this.lastSweep)?.lattice ?? null;
  }

  public sweepsFor(size: TransitionSize): readonly TemperatureSweep[] {
    return this.completedSweeps.get(size) ?? [];
  }

  public canRun(size: TransitionSize): boolean {
    return this.sweepsFor(size).length < MAX_SWEEPS_PER_SIZE;
  }

  /** Start a sweep at the selected size. */
  public startSweep(): void {
    const size = this.sizeProperty.value as TransitionSize;
    if (this.runningSweep || !this.canRun(size)) {
      return;
    }
    this.runningSweep = new TemperatureSweep(size, this.random);
    this.isRunningProperty.value = true;
    this.latticeChangedEmitter.emit();
  }

  /** Abandon the sweep in progress and discard its points. */
  public cancelSweep(): void {
    if (this.runningSweep) {
      this.runningSweep = null;
      this.isRunningProperty.value = false;
      this.latticeChangedEmitter.emit();
      this.dataChangedEmitter.emit();
    }
  }

  public clearData(): void {
    this.cancelSweep();
    this.completedSweeps.clear();
    this.lastSweep = null;
    this.completedCountProperty.reset();
    this.verdictProperty.reset();
    this.dataChangedEmitter.emit();
    this.latticeChangedEmitter.emit();
  }

  /**
   * Work is fixed per frame rather than per second, so the same clicks always give
   * the same data and a slow computer only takes longer.
   */
  public step(_dt: number): void {
    const sweep = this.runningSweep;
    if (!sweep) {
      return;
    }
    const updates = Math.min(
      MAX_UPDATES_PER_FRAME,
      Math.max(1, Math.floor(SPIN_FLIPS_PER_FRAME / sweep.lattice.siteCount)),
    );
    let added = false;
    for (let i = 0; i < updates && !sweep.isComplete; i++) {
      added = sweep.update() || added;
    }
    if (sweep.isComplete) {
      this.finishSweep(sweep);
    } else if (added) {
      this.dataChangedEmitter.emit();
    }
    this.latticeChangedEmitter.emit();
  }

  private finishSweep(sweep: TemperatureSweep): void {
    this.completedSweeps.set(sweep.size, [...this.sweepsFor(sweep.size), sweep]);
    this.runningSweep = null;
    this.lastSweep = sweep;
    this.completedCountProperty.value++;
    this.isRunningProperty.value = false;
    this.dataChangedEmitter.emit();
    this.sweepCompletedEmitter.emit(sweep);
  }

  /** The averaged curve for one size, hot to cold, including the sweep in progress. */
  public curveFor(size: TransitionSize, quantity: Quantity): CurvePoint[] {
    const sweeps = [...this.sweepsFor(size)];
    if (this.runningSweep?.size === size) {
      sweeps.push(this.runningSweep);
    }
    const longest = Math.max(0, ...sweeps.map((sweep) => sweep.points.length));
    return Array.from({ length: longest }, (_, index) => {
      const points = sweeps.flatMap((sweep) => sweep.points[index] ?? []) as SweepPoint[];
      const values = points.map((point) => point[quantity]);
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
      return {
        temperature: (points[0] as SweepPoint).temperature,
        mean,
        standardError: values.length < 2 ? null : Math.sqrt(squares / (values.length - 1) / values.length),
      };
    });
  }

  /** Where a quantity peaked in the completed sweeps of one size, or null without any. */
  public peakSpread(size: TransitionSize, quantity: Quantity): PeakSpread | null {
    const peaks = this.sweepsFor(size).map((sweep) => sweep.peakTemperature(quantity));
    return peaks.length === 0 ? null : { min: Math.min(...peaks), max: Math.max(...peaks) };
  }

  /** Compare the student's band with the exact transition temperature. */
  public checkEstimate(): EstimateVerdict {
    const inside = Math.abs(this.estimateProperty.value - CRITICAL_TEMPERATURE) <= this.uncertaintyProperty.value;
    const tight = this.uncertaintyProperty.value <= TIGHT_UNCERTAINTY;
    this.verdictProperty.value = inside ? (tight ? "tight" : "wide") : "outside";
    this.hasCheckedProperty.value = true;
    return this.verdictProperty.value;
  }

  public reset(): void {
    this.clearData();
    this.random.setSeed(TRANSITION_SEED);
    this.sizeProperty.reset();
    this.quantityProperty.reset();
    this.scalePeaksProperty.reset();
    this.estimateProperty.reset();
    this.uncertaintyProperty.reset();
    this.verdictProperty.reset();
    this.showExactProperty.reset();
    this.hasCheckedProperty.reset();
  }

  public dispose(): void {
    this.canCheckProperty.dispose();
    this.sizeProperty.dispose();
    this.quantityProperty.dispose();
    this.scalePeaksProperty.dispose();
    this.isRunningProperty.dispose();
    this.completedCountProperty.dispose();
    this.estimateProperty.dispose();
    this.uncertaintyProperty.dispose();
    this.verdictProperty.dispose();
    this.hasCheckedProperty.dispose();
    this.showExactProperty.dispose();
    this.dataChangedEmitter.dispose();
    this.latticeChangedEmitter.dispose();
    this.sweepCompletedEmitter.dispose();
  }
}
