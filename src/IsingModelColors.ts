/**
 * IsingModelColors.ts
 *
 * Defines all dynamic colors for the simulation using ProfileColorProperty.
 *
 * Each color has two profiles:
 *   - "default"   — used in standard (dark) mode
 *   - "projector" — used when the user enables Projector Mode in Preferences
 *
 * SceneryStack switches profiles automatically; no manual toggling is needed.
 *
 * ── Usage ─────────────────────────────────────────────────────────────────────
 * Import IsingModelColors and pass properties directly to Node's fillProperty or
 * strokeProperty options:
 *
 *   import IsingModelColors from "../../IsingModelColors.js";
 *
 *   new Rectangle( 0, 0, 100, 50, {
 *     fillProperty: IsingModelColors.backgroundColorProperty,
 *   });
 *
 * ── How to add a color ────────────────────────────────────────────────────────
 * Add a new ProfileColorProperty entry to the IsingModelColors object below.
 * Always provide both "default" and "projector" values.
 */
import { ProfileColorProperty } from "scenerystack/scenery";
import IsingModelNamespace from "./IsingModelNamespace.js";

const IsingModelColors = {
  /**
   * Background color for the simulation screen.
   * Deep navy in default mode; white in projector mode.
   */
  backgroundColorProperty: new ProfileColorProperty(IsingModelNamespace, "background", {
    default: "#1a1a2e",
    projector: "#ffffff",
  }),

  /**
   * Primary accent color for highlights, selected items, and key UI elements.
   * Sky blue in default mode; dark navy in projector mode.
   */
  accentColorProperty: new ProfileColorProperty(IsingModelNamespace, "accent", {
    default: "#4fc3f7",
    projector: "#1a1a2e",
  }),

  /**
   * Background fill for control panels and dialogs.
   * Deep blue in default mode; light gray in projector mode.
   */
  panelBackgroundColorProperty: new ProfileColorProperty(IsingModelNamespace, "panelBackground", {
    default: "#16213e",
    projector: "#f5f5f5",
  }),

  /**
   * Border/stroke color for control panels and dialogs.
   * Teal-navy in default mode; medium gray in projector mode.
   */
  panelBorderColorProperty: new ProfileColorProperty(IsingModelNamespace, "panelBorder", {
    default: "#0f3460",
    projector: "#999999",
  }),

  /**
   * Text color for labels, readouts, and general UI text.
   * Near-white in default mode; near-black in projector mode.
   */
  textColorProperty: new ProfileColorProperty(IsingModelNamespace, "text", {
    default: "#e0e0e0",
    projector: "#1a1a1a",
  }),

  // ── Spins ───────────────────────────────────────────────────────────────────────

  /** A spin pointing up. */
  spinUpColorProperty: new ProfileColorProperty(IsingModelNamespace, "spinUp", {
    default: "#ffca28",
    projector: "#ffb300",
  }),

  /** A spin pointing down. */
  spinDownColorProperty: new ProfileColorProperty(IsingModelNamespace, "spinDown", {
    default: "#1e4f9c",
    projector: "#1565c0",
  }),

  /** Arrow on an up spin. */
  spinUpArrowColorProperty: new ProfileColorProperty(IsingModelNamespace, "spinUpArrow", {
    default: "#1a1a2e",
    projector: "#1a1a1a",
  }),

  /** Arrow on a down spin. */
  spinDownArrowColorProperty: new ProfileColorProperty(IsingModelNamespace, "spinDownArrow", {
    default: "#ffffff",
    projector: "#ffffff",
  }),

  /** Lattice frame and the gaps between large cells. */
  latticeStrokeColorProperty: new ProfileColorProperty(IsingModelNamespace, "latticeStroke", {
    default: "#8a90b8",
    projector: "#455a64",
  }),

  /** Outline of the selected spin. */
  selectionColorProperty: new ProfileColorProperty(IsingModelNamespace, "selection", {
    default: "#ff5c8a",
    projector: "#c2185b",
  }),

  /** The four bonds of the selected spin before the answer is shown. */
  bondColorProperty: new ProfileColorProperty(IsingModelNamespace, "bond", {
    default: "#ffffff",
    projector: "#1a1a1a",
  }),

  // ── Results ─────────────────────────────────────────────────────────────────────

  /** A correct prediction or estimate. */
  successColorProperty: new ProfileColorProperty(IsingModelNamespace, "success", {
    default: "#81c784",
    projector: "#2e7d32",
  }),

  /** A wrong prediction, an estimate to improve, or a lattice stuck in domains. */
  warningColorProperty: new ProfileColorProperty(IsingModelNamespace, "warning", {
    default: "#ffb74d",
    projector: "#bf360c",
  }),

  // ── Graphs ──────────────────────────────────────────────────────────────────────

  /** Graph plotting area. */
  graphBackgroundColorProperty: new ProfileColorProperty(IsingModelNamespace, "graphBackground", {
    default: "#10162b",
    projector: "#ffffff",
  }),

  /** Graph grid lines. */
  graphGridColorProperty: new ProfileColorProperty(IsingModelNamespace, "graphGrid", {
    default: "#2a3355",
    projector: "#dddddd",
  }),

  /** Graph frame. */
  graphAxisColorProperty: new ProfileColorProperty(IsingModelNamespace, "graphAxis", {
    default: "#8a90b8",
    projector: "#555555",
  }),

  /** The |m| trace on the Domains graph. */
  traceColorProperty: new ProfileColorProperty(IsingModelNamespace, "trace", {
    default: "#4fc3f7",
    projector: "#0277bd",
  }),

  /** Curve for the 8 × 8 lattice. */
  size8ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size8", {
    default: "#4fc3f7",
    projector: "#0277bd",
  }),

  /** Curve for the 16 × 16 lattice. */
  size16ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size16", {
    default: "#aed581",
    projector: "#33691e",
  }),

  /** Curve for the 32 × 32 lattice. */
  size32ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size32", {
    default: "#ffb74d",
    projector: "#e65100",
  }),

  /** Curve for the 64 × 64 lattice. */
  size64ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size64", {
    default: "#f48fb1",
    projector: "#ad1457",
  }),

  /** Curve for the 128 × 128 lattice. */
  size128ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size128", {
    default: "#ff6e6e",
    projector: "#b71c1c",
  }),

  /** Curve for the 256 × 256 lattice. */
  size256ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size256", {
    default: "#4dd0b1",
    projector: "#00695c",
  }),

  /** Curve for the 512 × 512 lattice. */
  size512ColorProperty: new ProfileColorProperty(IsingModelNamespace, "size512", {
    default: "#fff59d",
    projector: "#5d4037",
  }),

  /** Band covering the student's estimate and its uncertainty. */
  estimateBandColorProperty: new ProfileColorProperty(IsingModelNamespace, "estimateBand", {
    default: "rgba(255,255,255,0.18)",
    projector: "rgba(26,26,46,0.14)",
  }),

  /** Line at the student's estimate. */
  estimateLineColorProperty: new ProfileColorProperty(IsingModelNamespace, "estimateLine", {
    default: "#ffffff",
    projector: "#1a1a2e",
  }),

  /** The exact infinite-lattice result. */
  exactColorProperty: new ProfileColorProperty(IsingModelNamespace, "exact", {
    default: "#ce93d8",
    projector: "#6a1b9a",
  }),

  // ── Light control surfaces ───────────────────────────────────────────────────
  // White chrome (combo boxes, flat push buttons, editable input fields) stays light
  // in both profiles; its text stays dark. Same values in default and projector mode,
  // but defined here so every color lives in one themeable place.

  /** Fill of light control surfaces: combo-box button/list, editable input fields. */
  controlSurfaceColorProperty: new ProfileColorProperty(IsingModelNamespace, "controlSurface", {
    default: "#ffffff",
    projector: "#ffffff",
  }),

  /** Fill of a disabled control surface (grayed-out editable input field). */
  controlSurfaceDisabledColorProperty: new ProfileColorProperty(IsingModelNamespace, "controlSurfaceDisabled", {
    default: "#cccccc",
    projector: "#cccccc",
  }),

  /** Text on light control surfaces: combo items, flat-button labels, field values, preferences. */
  controlSurfaceTextColorProperty: new ProfileColorProperty(IsingModelNamespace, "controlSurfaceText", {
    default: "#1a1a1a",
    projector: "#1a1a1a",
  }),
};

export default IsingModelColors;
