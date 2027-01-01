/**
 * IsingLattice.ts
 *
 * An L × L square lattice of spins s = ±1 with periodic edges and the energy
 *
 *   E = −J Σ s_i s_j,
 *
 * summed over pairs of nearest neighbors. Energies are in units of J and
 * temperatures in units of J/k. L must be at least 3, because on a 2 × 2 lattice
 * the spins to the left and right are the same spin.
 *
 * Two updates are available, and both leave the Boltzmann distribution unchanged:
 *  - metropolisSweep: L² attempts, each on a spin chosen at random, accepted with
 *    probability min(1, exp(−ΔE/T)). This is the dynamics students watch.
 *  - clusterFlip: a Wolff cluster, which decorrelates quickly near the transition,
 *    where single flips alone take very long.
 */

import type { SpinRandom } from "./SpinRandom.js";

const NEIGHBOR_COUNT = 4;

export class IsingLattice {
  public readonly size: number;
  public readonly siteCount: number;
  /** +1 or −1 per site, row by row from the top left. */
  public readonly spins: Int8Array;
  /** Σ s_i, kept up to date by every change. */
  private spinSum: number;
  /** E/J, kept up to date by every change. */
  private totalEnergy: number;
  private readonly clusterStack: Int32Array;

  /** Every spin starts up. */
  public constructor(size: number) {
    if (size < 3) {
      throw new Error("IsingLattice: size must be at least 3");
    }
    this.size = size;
    this.siteCount = size * size;
    this.spins = new Int8Array(this.siteCount).fill(1);
    this.spinSum = this.siteCount;
    this.totalEnergy = -2 * this.siteCount;
    this.clusterStack = new Int32Array(this.siteCount);
  }

  /** E in units of J. */
  public get energy(): number {
    return this.totalEnergy;
  }

  /** M = Σ s_i. */
  public get magnetization(): number {
    return this.spinSum;
  }

  /** |M|/N, from 0 to 1. */
  public get absoluteMagnetizationPerSpin(): number {
    return Math.abs(this.spinSum) / this.siteCount;
  }

  /** E/N in units of J. */
  public get energyPerSpin(): number {
    return this.totalEnergy / this.siteCount;
  }

  /** Sites above, right of, below and left of a site, wrapping around the edges. */
  public neighborsOf(site: number): [number, number, number, number] {
    const { size, siteCount } = this;
    const column = site % size;
    return [
      site < size ? site + siteCount - size : site - size,
      column === size - 1 ? site - size + 1 : site + 1,
      site >= siteCount - size ? site - siteCount + size : site + size,
      column === 0 ? site + size - 1 : site - 1,
    ];
  }

  /** How many of the four neighbors point the same way as this spin. */
  public alignedNeighbors(site: number): number {
    return this.neighborsOf(site).filter((neighbor) => this.spins[neighbor] === this.spins[site]).length;
  }

  /** ΔE/J if this spin were flipped: 2 s_i Σ s_j over its neighbors. */
  public flipEnergyChange(site: number): number {
    return 2 * (2 * this.alignedNeighbors(site) - NEIGHBOR_COUNT);
  }

  public flip(site: number): void {
    const spin = this.spins[site] as number;
    this.totalEnergy += this.flipEnergyChange(site);
    this.spinSum -= 2 * spin;
    this.spins[site] = -spin;
  }

  /** Every spin up. */
  public align(): void {
    this.spins.fill(1);
    this.recount();
  }

  /** Every spin up or down with equal probability: infinite temperature. */
  public randomize(random: SpinRandom): void {
    for (let site = 0; site < this.siteCount; site++) {
      this.spins[site] = random.nextDouble() < 0.5 ? 1 : -1;
    }
    this.recount();
  }

  /** One sweep: as many attempts as there are spins, each on a spin chosen at random. */
  public metropolisSweep(temperature: number, random: SpinRandom): void {
    this.metropolisAttempts(temperature, random, this.siteCount);
  }

  /** Any number of Metropolis attempts, so that a long sweep can be made in parts. */
  public metropolisAttempts(temperature: number, random: SpinRandom, attempts: number): void {
    const { spins, size, siteCount } = this;
    const lastRow = siteCount - size;
    const accept4 = Math.exp(-4 / temperature);
    const accept8 = Math.exp(-8 / temperature);
    let energy = this.totalEnergy;
    let sum = this.spinSum;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const site = random.nextIndex(siteCount);
      const column = site % size;
      const spin = spins[site] as number;
      const neighborSum =
        (spins[site < size ? site + lastRow : site - size] as number) +
        (spins[column === size - 1 ? site - size + 1 : site + 1] as number) +
        (spins[site >= lastRow ? site - lastRow : site + size] as number) +
        (spins[column === 0 ? site + size - 1 : site - 1] as number);
      const change = 2 * spin * neighborSum;
      if (change <= 0 || random.nextDouble() < (change === 4 ? accept4 : accept8)) {
        spins[site] = -spin;
        energy += change;
        sum -= 2 * spin;
      }
    }
    this.totalEnergy = energy;
    this.spinSum = sum;
  }

  /** Grow one Wolff cluster from a random spin and flip all of it. */
  public clusterFlip(temperature: number, random: SpinRandom): void {
    const { spins, clusterStack, size, siteCount } = this;
    const lastRow = siteCount - size;
    const joinProbability = 1 - Math.exp(-2 / temperature);
    const start = random.nextIndex(siteCount);
    const oldSpin = spins[start] as number;
    let energy = this.totalEnergy;
    let depth = 0;
    let flipped = 1;

    // Flipping a spin as it joins marks it as visited. Its energy change is the sum
    // over its bonds at that moment; bonds inside the cluster cancel once both ends flip.
    const flipSite = (site: number): void => {
      energy += this.flipEnergyChange(site);
      spins[site] = -oldSpin;
      clusterStack[depth++] = site;
    };
    const tryJoin = (site: number): void => {
      if (spins[site] === oldSpin && random.nextDouble() < joinProbability) {
        flipSite(site);
        flipped++;
      }
    };
    flipSite(start);
    while (depth > 0) {
      const site = clusterStack[--depth] as number;
      const column = site % size;
      tryJoin(site < size ? site + lastRow : site - size);
      tryJoin(column === size - 1 ? site - size + 1 : site + 1);
      tryJoin(site >= lastRow ? site - lastRow : site + size);
      tryJoin(column === 0 ? site + size - 1 : site - 1);
    }
    this.totalEnergy = energy;
    this.spinSum -= 2 * oldSpin * flipped;
  }

  private recount(): void {
    let sum = 0;
    let bonds = 0;
    for (let site = 0; site < this.siteCount; site++) {
      const spin = this.spins[site] as number;
      const [, right, below] = this.neighborsOf(site);
      sum += spin;
      bonds += spin * ((this.spins[right] as number) + (this.spins[below] as number));
    }
    this.spinSum = sum;
    this.totalEnergy = -bonds;
  }
}
