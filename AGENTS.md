# AGENTS.md — Ising Model

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).
Physics for educators: [doc/model.md](doc/model.md). Architecture, design decisions and test coverage: [doc/implementation-notes.md](doc/implementation-notes.md).

## Project

Ising Model (`ising-model`) has three screens about spins on a square lattice: Neighbors (one flip at a time), Domains (Metropolis sweeps at a chosen temperature) and Transition (temperature sweeps and an estimate of T_c). Energies are in units of J, temperatures in J/k and time in sweeps.

## Key files

| File | Purpose |
|---|---|
| `src/IsingModelConstants.ts` | Ranges, defaults, sweep counts, work per frame and seeds |
| `src/common/model/IsingLattice.ts` | Spins, energy, Metropolis sweep and Wolff cluster flip |
| `src/common/model/SpinRandom.ts` | Fast seeded generator for the Monte Carlo loops |
| `src/common/model/ExactIsing.ts` | Onsager's T_c and the exact magnetization |
| `src/common/view/SpinLatticeNode.ts` | Canvas picture of a lattice, one bitmap pixel per spin |
| `src/common/view/GraphFrameNode.ts` | Axes, grid and titles shared by both graphs |
| `src/neighbors/model/NeighborsModel.ts` | Selection, prediction, check and flip |
| `src/neighbors/view/NeighborsLatticeNode.ts` | The lattice of arrows, its repeated border and the selection |
| `src/domains/model/DomainsModel.ts` | Sweeping lattice, history, averages and snapshots |
| `src/transition/model/TemperatureSweep.ts` | One independent run over all temperatures |
| `src/transition/model/TransitionModel.ts` | Sweeps per size, averaged curves, peaks and the estimate |

## Traps

- **Pick spins at random in `metropolisSweep`.** Visiting them in order, or by checkerboard, flips almost every spin on every sweep at high temperature and changes the domain dynamics.
- **Change spins only through `IsingLattice` methods.** They keep energy and magnetization up to date incrementally; a direct write to `spins` breaks both.
- **Models replace their lattices.** Look up `model.lattice` or `model.displayedLattice` on each paint and never cache it.
- **Restarting Domains draws random numbers**, so `reset()` re-seeds after resetting the size and before the final `restart`.
- **Transition does a fixed amount of work per frame**, independent of dt, so that the same clicks give the same data. Do not switch it to a time budget.
- **Do not measure after a data-dependent number of clusters.** `TemperatureSweep` fixes it at the end of equilibration; see the implementation notes.
- **Error bars compare whole sweeps.** Measurements within one sweep are correlated, so never compute an uncertainty from the number of updates.
- **The Neighbors prediction uses aqua radio buttons** because rectangular groups assert that one button is selected, and the prediction starts as `null`.
- **Keep T_c out of anything visible before a check.** The estimate is the point of the Transition screen.

## Accessibility

- The Neighbors lattice is one stop in the tab order with `role="application"`. Arrow keys move the selection through `IsingModelHotkeyData.MOVE_SELECTION`, which the keyboard-help dialog also reads.
- Domains speaks the steady average once, when enough sweeps have been made; Transition speaks each completed sweep.

## Compliance carve-outs

None yet.

## Testing

Run the tests with `npm test`. `tests/common/model/IsingLattice.test.ts` compares both updates with averages over all 2¹⁶ states of a 4 × 4 lattice, so a wrong acceptance rule fails there first.
