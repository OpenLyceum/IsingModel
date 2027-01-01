# Ising Model — Implementation Notes

Developer-facing notes for `ising-model`. The physics and every configured number are described for
educators in [model.md](model.md).

## Architecture

```
src/
  common/model/     IsingLattice (both updates), SpinRandom, ExactIsing
  common/view/      SpinLatticeNode, GraphFrameNode, shared controls, number formatting
  neighbors/        NeighborsModel; lattice of cells, prediction panel
  domains/          DomainsModel; |m| graph, snapshot strip
  transition/       TransitionModel, TemperatureSweep; sweep graph, peaks table, estimate panel
```

- `DomainsModel` composes the template's `TimeModel` as `timer`. Its clock counts sweeps, and the
  speed multipliers are sweeps per second. The other two screens have no clock: Neighbors changes
  only when the student acts, and Transition runs a job that ends by itself.
- Models own all randomness through one `SpinRandom` per screen, seeded from the constants.
- Views redraw on `latticeChangedEmitter` (spins) and `dataChangedEmitter` (measured points).

## Key design decisions

- **Incremental energy and magnetization.** Each flip adds its own ΔE and Δs, so measuring costs
  nothing. Tests recount from scratch after both kinds of update.
- **Random-site Metropolis on Domains.** An ordered pass is faster but accepts every ΔE ≤ 0 flip in
  sequence, which makes hot lattices blink. Random choice gives the dynamics usually described.
- **Metropolis plus Wolff on Transition.** Near T_c a 32 × 32 or larger lattice needs hundreds to
  thousands of Metropolis sweeps to forget its state. Cluster flips after each sweep remove most
  of that slowdown, and both updates keep the Boltzmann distribution.
- **Clusters per update are fixed while measuring.** Equilibration flips clusters until half the
  lattice has turned over and records their mean size; measurement then uses the matching fixed
  number. Measuring after "enough spins flipped" would favor states that follow a large cluster.
- **Two temperature schedules.** `sweepTemperatures` gives lattices of 128 and up a narrow range with
  0.01 steps, because their peaks are narrower than the 0.05 steps of the wide range.
- **Uncertainty from repeated sweeps.** Updates within a sweep are correlated, so the error bars and
  the peak ranges compare independent sweeps.
- **Fixed work per frame.** `TransitionModel.step` ignores dt. It makes about
  350,000 spin visits per frame, so a sweep takes about 100 frames for L = 8, 750 for 64, 2600 for 128,
  3200 for 256 and 11,500 for 512. Domains
  caps itself at 8 sweeps or 350,000 attempted flips per frame, whichever is less, and drops the
  rest. A 1024 × 1024 sweep exceeds that, so `makePartOfSweep` spreads it over three frames.
- **Own random generator.** A large temperature sweep draws billions of numbers, so
  `SpinRandom` implements sfc32 in a few integer operations.
- **Bitmap lattice.** `SpinLatticeNode` writes one pixel per spin and scales the bitmap without
  smoothing. Drawing rectangles left seams between rows at fractional screen scales.
- **Hidden answers.** The Neighbors panel shows the acceptance probability only after a check,
  because it gives ΔE away. On Transition the exact result unlocks after the first checked estimate.

## Accessibility

- The Neighbors lattice is one focusable node. Each move speaks the row, column, spin and four
  neighbors, without counting them for the student.
- Aligned and opposed bonds differ in dash pattern as well as color, and lattice sizes differ in
  marker shape.
- The Domains summary rounds the sweep count to hundreds so that it does not change every frame.
- Negative energies are spoken through `a11y.common.minusPattern`, since some screen readers skip a
  minus sign.
- The preferences dialog content has 1 × 1 local bounds so that keyboard focus highlights work while
  it is empty.

## Testing

- `tests/common/model/IsingLattice.test.ts` — wrapping, ΔE of every site, running totals, both
  updates against exact 4 × 4 averages, |m| at T = 2 against Yang's result, generator repeatability.
- `tests/neighbors/model/NeighborsModel.test.ts` — one count per check, ΔE reversal, acceptance
  probability, wrapping selection, reset.
- `tests/domains/model/DomainsModel.test.ts` — playback speed, work cap, averaging window, history
  window, the domain warning, snapshots, reset.
- `tests/transition/model/TransitionModel.test.ts` — temperatures visited, peaks growing and moving
  toward T_c, error bars, cancelled sweeps, verdicts, reset.
- `tests/memory-leak.test.ts` — every model and disposable view node.
