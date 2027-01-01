/**
 * IsingModelConstants.ts
 *
 * Every named numeric constant used across the simulation. Energies are in units
 * of the coupling J, temperatures in units of J/k and times in sweeps (one
 * attempted flip per spin on average). Layout values are in screen pixels.
 */

import { Range } from "scenerystack/dot";
import { PhetFont } from "scenerystack/scenery-phet";
import IsingModelNamespace from "./IsingModelNamespace.js";

// ── Layout / chrome (screen pixels) ───────────────────────────────────────────

/** Margin between the screen edge and edge-anchored controls (e.g. Reset All). */
export const SCREEN_VIEW_MARGIN = 20;

/** Corner radius shared by control panels and dialogs. */
export const PANEL_CORNER_RADIUS = 6;

/** Width of the control panel on the right of every screen. */
export const CONTROL_PANEL_WIDTH = 240;

/** Vertical spacing between rows of a control panel. */
export const CONTROL_SPACING = 8;

export const FONTS = {
  TITLE: new PhetFont({ size: 14, weight: "bold" }),
  LABEL: new PhetFont(13),
  READOUT: new PhetFont(14),
  SMALL: new PhetFont(11),
  STATUS: new PhetFont({ size: 14, weight: "bold" }),
} as const;

// ── Neighbors ────────────────────────────────────────────────────────────────

/** Spins along each side of the hand-flipped lattice. */
export const NEIGHBORS_LATTICE_SIZE = 6;
/** Energy changes a single flip can make, in units of J. */
export const FLIP_ENERGY_CHANGES = [-8, -4, 0, 4, 8] as const;
export const NEIGHBORS_TEMPERATURE_RANGE = new Range(0.5, 5);
export const NEIGHBORS_TEMPERATURE_DEFAULT = 2.5;
export const NEIGHBORS_SEED = 1925;
/** The spin selected at the start: third row, third column. */
export const NEIGHBORS_INITIAL_SELECTION = 14;

// ── Domains ──────────────────────────────────────────────────────────────────

export const DOMAINS_SIZES = [32, 64, 128, 256, 512, 1024] as const;
export const DOMAINS_SIZE_DEFAULT = 128;
export const DOMAINS_TEMPERATURE_RANGE = new Range(0.5, 5);
export const DOMAINS_TEMPERATURE_DEFAULT = 1.5;
/** Temperature step of every temperature slider. */
export const TEMPERATURE_STEP = 0.05;
/** Sweeps per second of playback at each speed. */
export const SWEEPS_PER_SECOND_SLOW = 4;
export const SWEEPS_PER_SECOND_NORMAL = 30;
export const SWEEPS_PER_SECOND_FAST = 240;
/** Most sweeps made in one animation frame, so a slow frame cannot snowball. */
export const MAX_SWEEPS_PER_FRAME = 8;
/** Most attempted flips in one animation frame on Domains. A larger sweep is spread over several frames. */
export const DOMAINS_FLIPS_PER_FRAME = 350_000;
/** Sweeps between points of the graph. */
export const HISTORY_INTERVAL = 2;
/** Sweeps shown on the graph. */
export const HISTORY_WINDOW = 2000;
/** Sweeps averaged for the steady readout of |m|. */
export const AVERAGING_WINDOW = 500;
export const SNAPSHOT_CAPACITY = 3;
/** Below this temperature a settled lattice has |m| above 0.9. */
export const STRIPE_TEMPERATURE = 2;
/** A cold lattice still below this |m| after STRIPE_SWEEPS_PER_SITE × L² sweeps is stuck in domains. */
export const STRIPE_MAGNETIZATION = 0.8;
/** Domains take a time proportional to L² to cross the lattice, so the wait grows with L². */
export const STRIPE_SWEEPS_PER_SITE = 1;
export const DOMAINS_SEED = 1944;

// ── Transition ───────────────────────────────────────────────────────────────

export const TRANSITION_SIZES = [8, 16, 32, 64] as const;
export type TransitionSize = (typeof TRANSITION_SIZES)[number];
export const TRANSITION_SIZE_DEFAULT: TransitionSize = 8;
/** Temperatures visited by a sweep, hot to cold. */
export const TRANSITION_TEMPERATURE_RANGE = new Range(1.6, 3.2);
/** Updates discarded after each temperature change, and updates then measured. */
export const EQUILIBRATION_UPDATES = 200;
export const MEASUREMENT_UPDATES = 1000;
/** Most attempted spin flips per animation frame. */
export const SPIN_FLIPS_PER_FRAME = 150_000;
/** Most updates per animation frame, so small lattices can still be watched. */
export const MAX_UPDATES_PER_FRAME = 400;
export const MAX_SWEEPS_PER_SIZE = 10;
export const ESTIMATE_RANGE = new Range(1.8, 3);
export const ESTIMATE_DEFAULT = 2.6;
export const UNCERTAINTY_RANGE = new Range(0.01, 0.3);
export const UNCERTAINTY_DEFAULT = 0.2;
export const ESTIMATE_STEP = 0.01;
/** A band wider than this contains the answer without saying much. */
export const TIGHT_UNCERTAINTY = 0.08;
export const TRANSITION_SEED = 1952;

IsingModelNamespace.register("IsingModelConstants", {
  SCREEN_VIEW_MARGIN,
  PANEL_CORNER_RADIUS,
  CONTROL_PANEL_WIDTH,
});
