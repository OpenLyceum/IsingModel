/**
 * DomainsModel.ts
 *
 * A large lattice in contact with a heat bath, updated by Metropolis sweeps.
 * Students change the temperature, watch domains grow or dissolve, compare the
 * average of |m| once it has settled and keep snapshots.
 *
 * The timer's clock counts sweeps, not seconds.
 */

import { createObservableArray, Emitter, NumberProperty, type ObservableArray } from "scenerystack/axon";
import type { TModel } from "scenerystack/joist";
import { TimeSpeed } from "scenerystack/scenery-phet";
import { IsingLattice } from "../../common/model/IsingLattice.js";
import { SpinRandom } from "../../common/model/SpinRandom.js";
import { TimeModel } from "../../common/TimeModel.js";
import {
  AVERAGING_WINDOW,
  DOMAINS_FLIPS_PER_FRAME,
  DOMAINS_SEED,
  DOMAINS_SIZE_DEFAULT,
  DOMAINS_TEMPERATURE_DEFAULT,
  DOMAINS_TEMPERATURE_RANGE,
  HISTORY_INTERVAL,
  HISTORY_WINDOW,
  MAX_SWEEPS_PER_FRAME,
  SNAPSHOT_CAPACITY,
  STRIPE_MAGNETIZATION,
  STRIPE_SWEEPS_PER_SITE,
  STRIPE_TEMPERATURE,
  SWEEPS_PER_SECOND_FAST,
  SWEEPS_PER_SECOND_NORMAL,
  SWEEPS_PER_SECOND_SLOW,
} from "../../IsingModelConstants.js";

export type HistoryPoint = {
  readonly sweep: number;
  readonly absoluteMagnetization: number;
};

export type Snapshot = {
  readonly size: number;
  readonly spins: Int8Array;
  readonly temperature: number;
  readonly absoluteMagnetization: number;
  /** Sweeps made at that temperature before the snapshot. */
  readonly sweepsAtTemperature: number;
};

export class DomainsModel implements TModel {
  /** Counts sweeps; the speeds are sweeps per second. */
  public readonly timer = new TimeModel({
    units: null,
    timeSpeedMultipliers: new Map([
      [TimeSpeed.FAST, SWEEPS_PER_SECOND_FAST],
      [TimeSpeed.NORMAL, SWEEPS_PER_SECOND_NORMAL],
      [TimeSpeed.SLOW, SWEEPS_PER_SECOND_SLOW],
    ]),
  });
  public readonly sizeProperty = new NumberProperty(DOMAINS_SIZE_DEFAULT);
  public readonly temperatureProperty = new NumberProperty(DOMAINS_TEMPERATURE_DEFAULT, {
    range: DOMAINS_TEMPERATURE_RANGE,
  });
  /** Sweeps since the temperature, the size or the spins were last set. */
  public readonly sweepsAtTemperatureProperty = new NumberProperty(0);
  public readonly snapshots: ObservableArray<Snapshot> = createObservableArray<Snapshot>();
  /** |m| over the last HISTORY_WINDOW sweeps. */
  public readonly history: HistoryPoint[] = [];
  /** Fires after any spin changes, once all derived state is up to date. */
  public readonly latticeChangedEmitter = new Emitter();

  private currentLattice = new IsingLattice(DOMAINS_SIZE_DEFAULT);
  private readonly random = new SpinRandom(DOMAINS_SEED);
  /** Fraction of a sweep owed from earlier frames. */
  private pendingSweeps = 0;
  /** Attempts already made in a sweep that is spread over several frames. */
  private attemptsMade = 0;

  public constructor() {
    this.currentLattice.randomize(this.random);
    this.recordHistory();
    this.sizeProperty.lazyLink((size) => {
      this.currentLattice = new IsingLattice(size);
      this.restart(true);
    });
    this.temperatureProperty.lazyLink(() => this.sweepsAtTemperatureProperty.reset());
  }

  /** The lattice being simulated. Replaced when the size changes, so look it up on every redraw. */
  public get lattice(): IsingLattice {
    return this.currentLattice;
  }

  /** Mean of |m| over the last AVERAGING_WINDOW sweeps, or null until that many were made at this temperature. */
  public get steadyMagnetization(): number | null {
    if (this.sweepsAtTemperatureProperty.value < AVERAGING_WINDOW) {
      return null;
    }
    const start = this.timer.timeProperty.value - AVERAGING_WINDOW;
    const recent = this.history.filter((point) => point.sweep > start);
    return recent.reduce((sum, point) => sum + point.absoluteMagnetization, 0) / recent.length;
  }

  /** Whether a cold lattice has been left split into long-lived domains instead of ordering. */
  public get isStuckInDomains(): boolean {
    return (
      this.temperatureProperty.value < STRIPE_TEMPERATURE &&
      this.sweepsAtTemperatureProperty.value >= STRIPE_SWEEPS_PER_SITE * this.lattice.siteCount &&
      this.lattice.absoluteMagnetizationPerSpin < STRIPE_MAGNETIZATION
    );
  }

  public step(dt: number): void {
    if (!this.timer.isPlayingProperty.value) {
      return;
    }
    this.pendingSweeps += this.timer.scaledDt(dt);
    const { siteCount } = this.lattice;
    if (siteCount > DOMAINS_FLIPS_PER_FRAME) {
      if (this.attemptsMade > 0 || this.pendingSweeps >= 1) {
        this.makePartOfSweep();
      }
      return;
    }
    const affordable = Math.floor(DOMAINS_FLIPS_PER_FRAME / siteCount);
    const sweeps = Math.min(Math.floor(this.pendingSweeps), MAX_SWEEPS_PER_FRAME, affordable);
    // Keep only the fraction: sweeps a slow frame could not make are dropped.
    this.pendingSweeps %= 1;
    if (sweeps > 0) {
      this.makeSweeps(sweeps);
    }
  }

  /** Make whole sweeps whether or not the sim is playing. The first completes any sweep left unfinished. */
  public makeSweeps(count: number): void {
    for (let i = 0; i < count; i++) {
      this.lattice.metropolisAttempts(
        this.temperatureProperty.value,
        this.random,
        this.lattice.siteCount - this.attemptsMade,
      );
      this.finishSweep();
    }
    this.sweepsAtTemperatureProperty.value += count;
    this.latticeChangedEmitter.emit();
  }

  /** One frame's share of a sweep that is too large for a single frame. */
  private makePartOfSweep(): void {
    if (this.attemptsMade === 0) {
      this.pendingSweeps %= 1;
    }
    const { siteCount } = this.lattice;
    const attempts = Math.min(DOMAINS_FLIPS_PER_FRAME, siteCount - this.attemptsMade);
    this.lattice.metropolisAttempts(this.temperatureProperty.value, this.random, attempts);
    this.attemptsMade += attempts;
    if (this.attemptsMade === siteCount) {
      this.finishSweep();
      this.sweepsAtTemperatureProperty.value++;
    }
    this.latticeChangedEmitter.emit();
  }

  /** Count a completed sweep and record it on the graph. */
  private finishSweep(): void {
    this.attemptsMade = 0;
    this.timer.advance(1);
    if (this.timer.timeProperty.value % HISTORY_INTERVAL === 0) {
      this.recordHistory();
    }
  }

  /** Start again from random spins (very hot) or from every spin up (very cold). */
  public restart(randomSpins: boolean): void {
    if (randomSpins) {
      this.lattice.randomize(this.random);
    } else {
      this.lattice.align();
    }
    this.pendingSweeps = 0;
    this.attemptsMade = 0;
    this.history.length = 0;
    this.timer.timeProperty.reset();
    this.recordHistory();
    this.sweepsAtTemperatureProperty.reset();
    this.latticeChangedEmitter.emit();
  }

  /** Keep a copy of the lattice, dropping the oldest when the strip is full. */
  public takeSnapshot(): Snapshot {
    const snapshot: Snapshot = {
      size: this.lattice.size,
      spins: this.lattice.spins.slice(),
      temperature: this.temperatureProperty.value,
      absoluteMagnetization: this.lattice.absoluteMagnetizationPerSpin,
      sweepsAtTemperature: this.sweepsAtTemperatureProperty.value,
    };
    if (this.snapshots.length === SNAPSHOT_CAPACITY) {
      this.snapshots.shift();
    }
    this.snapshots.push(snapshot);
    return snapshot;
  }

  private recordHistory(): void {
    const sweep = this.timer.timeProperty.value;
    this.history.push({ sweep, absoluteMagnetization: this.lattice.absoluteMagnetizationPerSpin });
    while ((this.history[0] as HistoryPoint).sweep < sweep - HISTORY_WINDOW) {
      this.history.shift();
    }
  }

  public reset(): void {
    this.timer.reset();
    this.temperatureProperty.reset();
    this.snapshots.clear();
    this.sizeProperty.reset();
    // Changing the size draws random numbers, so re-seed after it.
    this.random.setSeed(DOMAINS_SEED);
    this.restart(true);
  }

  public dispose(): void {
    this.timer.dispose();
    this.sizeProperty.dispose();
    this.temperatureProperty.dispose();
    this.sweepsAtTemperatureProperty.dispose();
    this.snapshots.dispose();
    this.latticeChangedEmitter.dispose();
  }
}
