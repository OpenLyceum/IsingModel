/**
 * SpinRandom.ts
 *
 * A small seeded generator (Chris Doty-Humphrey's sfc32) for the Monte Carlo
 * loops. They draw two numbers per attempted flip, hundreds of millions in a
 * long sweep, which is too many for the general-purpose dot Random.
 */

const WARM_UP_DRAWS = 12;
const TWO_TO_32 = 2 ** 32;

export class SpinRandom {
  private a = 0;
  private b = 0;
  private c = 0;
  private counter = 1;

  public constructor(seed: number) {
    this.setSeed(seed);
  }

  /** Restart the sequence that belongs to this seed. */
  public setSeed(seed: number): void {
    this.a = 0;
    this.b = Math.trunc(seed);
    this.c = 0;
    this.counter = 1;
    for (let i = 0; i < WARM_UP_DRAWS; i++) {
      this.nextDouble();
    }
  }

  /** Uniform in [0, 1). */
  public nextDouble(): number {
    const result = (this.a + this.b + this.counter) | 0;
    this.counter = (this.counter + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (((this.c << 21) | (this.c >>> 11)) + result) | 0;
    return (result >>> 0) / TWO_TO_32;
  }

  /** Uniform whole number in [0, n). */
  public nextIndex(n: number): number {
    return Math.floor(this.nextDouble() * n);
  }
}
