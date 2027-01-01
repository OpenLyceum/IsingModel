/**
 * neighborsDescriptions.ts
 *
 * Words for the selected spin and its four neighbors, shared by the screen
 * summary and the spoken responses.
 */

import { StringManager } from "../../i18n/StringManager.js";
import type { NeighborsModel } from "../model/NeighborsModel.js";

/** Values for the {{size}}, {{row}}, {{column}}, {{spin}} and neighbor placeholders. */
export function describeSelection(model: NeighborsModel) {
  const common = StringManager.getInstance().getCommonA11yStrings();
  const { lattice } = model;
  const site = model.selectedSiteProperty.value;
  const word = (index: number) =>
    lattice.spins[index] === 1 ? common.upStringProperty.value : common.downStringProperty.value;
  const [above, right, below, left] = lattice.neighborsOf(site);
  return {
    size: lattice.size,
    row: Math.floor(site / lattice.size) + 1,
    column: (site % lattice.size) + 1,
    spin: word(site),
    above: word(above),
    right: word(right),
    below: word(below),
    left: word(left),
  };
}
