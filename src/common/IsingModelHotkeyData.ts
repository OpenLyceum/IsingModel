/**
 * IsingModelHotkeyData.ts
 *
 * Keyboard shortcuts of the simulation, shared by the listeners and the
 * keyboard-help dialog.
 */

import { HotkeyData } from "scenerystack/scenery";
import { StringManager } from "../i18n/StringManager.js";

const IsingModelHotkeyData = {
  /** Select the spin next to the selected one. */
  MOVE_SELECTION: new HotkeyData({
    keys: ["arrowUp", "arrowRight", "arrowDown", "arrowLeft"],
    repoName: "ising-model",
    keyboardHelpDialogLabelStringProperty:
      StringManager.getInstance().getNeighborsStrings().moveSelectionStringProperty,
  }),
} as const;

export default IsingModelHotkeyData;
