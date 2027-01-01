/**
 * NeighborsModel.ts
 *
 * A small lattice the student flips by hand. They select a spin, predict the
 * energy change of flipping it, check the prediction against its four bonds and
 * then flip it or move on. Nothing here runs in time.
 */

import { BooleanProperty, Emitter, NumberProperty, Property } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import { IsingLattice } from "../../common/model/IsingLattice.js";
import { SpinRandom } from "../../common/model/SpinRandom.js";
import {
  type FLIP_ENERGY_CHANGES,
  NEIGHBORS_SEED,
  NEIGHBORS_SIZE_DEFAULT,
  NEIGHBORS_SIZES,
  NEIGHBORS_TEMPERATURE_DEFAULT,
  NEIGHBORS_TEMPERATURE_RANGE,
} from "../../IsingModelConstants.js";

/** A predicted ΔE/J, or null before the student chooses one. */
export type EnergyPrediction = (typeof FLIP_ENERGY_CHANGES)[number] | null;

/** The spin selected at the start: just above and left of the middle. */
function initialSelection(size: number): number {
  const middle = size / 2 - 1;
  return middle * size + middle;
}

export class NeighborsModel implements TModel {
  public readonly sizeProperty = new NumberProperty(NEIGHBORS_SIZE_DEFAULT, { validValues: [...NEIGHBORS_SIZES] });
  /** Index of the selected spin. */
  public readonly selectedSiteProperty = new NumberProperty(initialSelection(NEIGHBORS_SIZE_DEFAULT), {
    numberType: "Integer",
    range: new Range(0, Math.max(...NEIGHBORS_SIZES) ** 2 - 1),
  });
  public readonly predictionProperty = new Property<EnergyPrediction>(null);
  /** Whether the prediction for this spin has been checked and the answer shown. */
  public readonly checkedProperty = new BooleanProperty(false);
  public readonly temperatureProperty = new NumberProperty(NEIGHBORS_TEMPERATURE_DEFAULT, {
    range: NEIGHBORS_TEMPERATURE_RANGE,
  });
  /** Checked predictions, and how many were right. */
  public readonly checkedCountProperty = new NumberProperty(0);
  public readonly correctCountProperty = new NumberProperty(0);
  /** Fires after any spin changes, or the whole lattice is replaced. */
  public readonly latticeChangedEmitter = new Emitter();

  private currentLattice = new IsingLattice(NEIGHBORS_SIZE_DEFAULT);
  private readonly random = new SpinRandom(NEIGHBORS_SEED);

  public constructor() {
    this.lattice.randomize(this.random);
    this.sizeProperty.lazyLink((size) => {
      this.clearPrediction();
      this.currentLattice = new IsingLattice(size);
      this.lattice.randomize(this.random);
      // The new size and spins must be in place before listeners hear of the new selection.
      this.selectedSiteProperty.value = initialSelection(size);
      this.latticeChangedEmitter.emit();
    });
  }

  /** The lattice on screen. Replaced when the size changes, so look it up on every use. */
  public get lattice(): IsingLattice {
    return this.currentLattice;
  }

  /** ΔE/J of flipping the selected spin. */
  public get energyChange(): number {
    return this.lattice.flipEnergyChange(this.selectedSiteProperty.value);
  }

  /** Energy of the selected spin's four bonds, in units of J. */
  public get bondEnergy(): number {
    return -this.energyChange / 2;
  }

  /** Probability that the Metropolis rule accepts the flip at the chosen temperature. */
  public get acceptanceProbability(): number {
    return Math.min(1, Math.exp(-this.energyChange / this.temperatureProperty.value));
  }

  public get predictionCorrect(): boolean {
    return this.predictionProperty.value === this.energyChange;
  }

  /** Select a spin. Choosing a different one starts a new prediction. */
  public select(site: number): void {
    if (site !== this.selectedSiteProperty.value) {
      this.clearPrediction();
      this.selectedSiteProperty.value = site;
    }
  }

  /** Move the selection one step, wrapping around the edges like the lattice itself. */
  public moveSelection(rows: number, columns: number): void {
    const size = this.lattice.size;
    const site = this.selectedSiteProperty.value;
    const row = (Math.floor(site / size) + rows + size) % size;
    const column = ((site % size) + columns + size) % size;
    this.select(row * size + column);
  }

  /** Compare the prediction with the answer and show it. Needs a prediction; counts once per spin. */
  public check(): void {
    if (this.predictionProperty.value === null || this.checkedProperty.value) {
      return;
    }
    if (this.predictionCorrect) {
      this.correctCountProperty.value++;
    }
    this.checkedCountProperty.value++;
    this.checkedProperty.value = true;
  }

  /** Flip the selected spin. Its next flip is a new question. */
  public flip(): void {
    this.clearPrediction();
    this.lattice.flip(this.selectedSiteProperty.value);
    this.latticeChangedEmitter.emit();
  }

  /** Draw new random spins. */
  public randomizeSpins(): void {
    this.clearPrediction();
    this.lattice.randomize(this.random);
    this.latticeChangedEmitter.emit();
  }

  private clearPrediction(): void {
    this.checkedProperty.reset();
    this.predictionProperty.reset();
  }

  public reset(): void {
    this.clearPrediction();
    this.temperatureProperty.reset();
    this.checkedCountProperty.reset();
    this.correctCountProperty.reset();
    // Changing the size draws random numbers, so re-seed after it.
    this.sizeProperty.reset();
    this.selectedSiteProperty.reset();
    this.random.setSeed(NEIGHBORS_SEED);
    this.lattice.randomize(this.random);
    this.latticeChangedEmitter.emit();
  }

  /** Nothing moves on its own on this screen. */
  public step(_dt: number): void {
    // Students drive every change.
  }

  public dispose(): void {
    this.sizeProperty.dispose();
    this.selectedSiteProperty.dispose();
    this.predictionProperty.dispose();
    this.checkedProperty.dispose();
    this.temperatureProperty.dispose();
    this.checkedCountProperty.dispose();
    this.correctCountProperty.dispose();
    this.latticeChangedEmitter.dispose();
  }
}
