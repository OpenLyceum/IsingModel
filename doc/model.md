# Ising Model — Model

Educator-facing description of what this simulation models. Code structure and design decisions
are in [implementation-notes.md](implementation-notes.md).

## Overview

The Ising model is the simplest model of a magnet that has a phase transition. Each site of a
lattice holds a spin that points up or down, and each spin interacts only with its nearest
neighbors. Cold lattices order, hot ones do not, and in two dimensions the change happens at a
sharp temperature when the lattice is infinite.

| Screen | Students… |
|---|---|
| **Neighbors** | select a spin, predict the energy change of flipping it from its four bonds, check the prediction, and see how likely the Metropolis rule is to accept that flip at a given temperature. |
| **Domains** | heat and cool a lattice in zero field, watch domains grow or dissolve, and compare snapshots and the average of \|m\| after it settles. |
| **Transition** | sweep the temperature for several lattice sizes, repeat the sweeps, and use the peaks of the fluctuations to estimate the transition temperature with an uncertainty. |

## Quantities and units

| Quantity | Meaning | Unit |
|---|---|---|
| s | Spin, +1 (up) or −1 (down) | dimensionless |
| J | Coupling between neighbors, positive (ferromagnetic) | sets the energy unit |
| T | Temperature | J/k |
| E | Energy, −J Σ s_i s_j over pairs of neighbors | J |
| N = L² | Number of spins | count |
| M, \|m\| | Σ s_i, and \|M\|/N | dimensionless |
| χ | Susceptibility per spin | 1/J |
| C | Heat capacity per spin | k |
| Sweep | N attempted flips (Domains), or one pass over all temperatures (Transition) | — |

## Neighbors

The lattice has 6 (default), 8, 12 or 16 spins per side and wraps around at its edges, so every spin has four neighbors. The faded
border repeats the opposite edge. A bond between aligned spins has energy −J and one between
opposed spins +J. Flipping a spin reverses the sign of its four bonds and leaves the others alone:

  ΔE = 2 J s_i Σ s_j,

which is −8, −4, 0, +4 or +8 J. After a check, the panel shows the bond energy before and after.
It also shows the probability that the Metropolis rule accepts the flip,

  p = min(1, exp(−ΔE / kT)).

Flipping the spin again gives the opposite ΔE. The Flip Spin button always flips the spin; it does
not apply the Metropolis rule.

## Domains

The lattice has 32, 64, 128 (default), 256, 512 or 1024 spins per side. In each sweep, N spins are chosen at random
one after another and each is flipped with the Metropolis probability. The sim runs 4, 30 or 240
sweeps per second, as far as the computer keeps up (at most 8 sweeps per
frame, 5 at 256 and 1 at 512; a sweep of the 1024 lattice takes 3 frames, so that size runs at no
more than about 20 sweeps per second). Temperature runs
from 0.5 to 5 J/k.

- **Random Spins** is the state of an infinitely hot lattice, and **All Spins Up** is one of the two
  states at T = 0. Starting from both at the same temperature is a good test of whether the lattice
  has settled.
- The mean of |m| covers the last 500 sweeps and appears once 500 have been made at the current
  temperature. Near the transition this is not long enough to settle, and the mean keeps wandering.
- A lattice cooled quickly from random spins sometimes ends up with two domains separated by
  straight boundaries that wrap around the lattice. This is a real feature of the model. Such a
  boundary costs energy, but no single flip on it lowers the energy, so it can last a very long
  time. Growing domains need a number of sweeps that grows as
  L², so the sim says so only when T < 2 J/k and |m| is still below 0.8 after L² sweeps (16,384 on the
  default lattice). The largest lattices therefore keep their domains for as long as anyone is likely
  to watch. Use them to see large-scale patterns and smaller fluctuations of |m|, and a small lattice
  to see complete ordering.
- |m| is plotted because a finite lattice can reverse its magnetization, and then the average of m
  itself is zero at every temperature.

## Transition

Each sweep starts from random spins and steps the temperature down. Lattices of 8, 16, 32 and 64
spins per side go from 3.2 to 1.6 J/k in steps of 0.05. Those of 128, 256 and 512 have much narrower
peaks, which such steps would miss, so they go only from 2.45 to 2.15 J/k in steps of 0.01. At every
temperature the first 200 updates are discarded and the next 1000 are measured (100 and 300 for 256
and 512):

  |m| = ⟨|M|⟩/N,  χ = (⟨M²⟩ − ⟨|M|⟩²)/(N kT),  C = (⟨E²⟩ − ⟨E⟩²)/(N kT²).

One update here is a Metropolis sweep followed by enough Wolff cluster flips to turn over about half
the lattice. This settles much faster near the transition and has the same equilibrium averages.

On a typical laptop a sweep takes about 2 seconds for 8 and 16, 3 for 32, 13 for 64, 45 for 128, 1
minute for 256 and 3 minutes for 512. The status line shows the progress, and a sweep can be stopped.

Repeating a sweep gives an independent measurement. With two or more sweeps of a size, the points
are means, the error bars are standard errors of the mean, and the table lists the lowest and
highest peak temperature found. A single value in the table is uncertain by at least about half a
temperature step. For 512, the peak is narrower than even the 0.01 step, so its measured height comes
out too low, although its position is right to within a step.

Peaks are higher and lie closer to the transition as the lattice grows. With the default random
numbers, typical susceptibility peaks are near 2.50 J/k (L = 8), 2.40 (16), 2.35 (32), 2.30 (64), 2.28 (128
and 256) and 2.27 (512).
Students should follow that trend to an infinite lattice and not quote the peak of a single size.

The estimate is compared with Onsager's exact result for the infinite lattice,

  kT_c/J = 2 / ln(1 + √2) ≈ 2.269.

After a check, students can show this line and, on the magnetization graph, the exact curve
|m| = [1 − sinh⁻⁴(2J/kT)]^(1/8). A band wider than ± 0.08 that contains T_c is reported as correct
but wide.

## Simplifications and assumptions

- Spins have two states, only nearest neighbors interact, and there is no external field.
- The Metropolis rule imitates contact with a heat bath. Its sweeps are not a physical time, and
  the way domains move depends on the rule, unlike the equilibrium averages.
- All random numbers are seeded, so a session repeats exactly after Reset All. Different sweeps
  within a session use different random numbers.
- On a finite lattice nothing is truly singular: χ and C have rounded peaks, and |m| has a tail
  above T_c of order 1/L.

## References

- L. Onsager, "Crystal statistics. I. A two-dimensional model with an order-disorder transition,"
  *Phys. Rev.* 65, 117–149 (1944): the exact transition temperature.
- C. N. Yang, "The spontaneous magnetization of a two-dimensional Ising model," *Phys. Rev.* 85,
  808–816 (1952).
- N. Metropolis et al., "Equation of state calculations by fast computing machines,"
  *J. Chem. Phys.* 21, 1087–1092 (1953).
- U. Wolff, "Collective Monte Carlo updating for spin systems," *Phys. Rev. Lett.* 62, 361–364 (1989).
- D. V. Schroeder, *An Introduction to Thermal Physics* (Addison-Wesley, 2000), section 8.2.
- [Baton's list of future simulations](https://github.com/OpenLyceum/Baton/blob/main/doc/future-simulations.md#ising-model),
  "Ising Model": the activity list this sim implements.
