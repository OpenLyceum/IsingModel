/**
 * ExactIsing.ts
 *
 * Exact results for the infinite square lattice, in units of J and k:
 * Onsager's transition temperature and the spontaneous magnetization published by
 * Onsager and derived by Yang.
 */

/** T_c = 2 / ln(1 + √2) ≈ 2.269. */
export const CRITICAL_TEMPERATURE = 2 / Math.log(1 + Math.SQRT2);

/** |m| = [1 − sinh(2/T)⁻⁴]^(1/8) below T_c and 0 from T_c up. */
export function spontaneousMagnetization(temperature: number): number {
  return temperature >= CRITICAL_TEMPERATURE ? 0 : (1 - Math.sinh(2 / temperature) ** -4) ** (1 / 8);
}
