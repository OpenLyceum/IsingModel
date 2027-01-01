/**
 * Memory-leak regression suite (fleet standard).
 *
 * List every model/view object that links Properties, adds listeners, or owns child
 * nodes, with a factory that builds a fresh instance. The shared harness in
 * tests/helpers/memoryLeak.ts (template-owned) checks that each one is garbage
 * collected after dispose() and leaves no survivors across repeated cycles
 * (idempotentDispose: true also checks a second dispose()). Add sim-specific leak
 * tests below using forceGC().
 */

import { StringProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import { describe, expect, it, vi } from "vitest";
import { TimeModel } from "../src/common/TimeModel.js";
import { GraphFrameNode } from "../src/common/view/GraphFrameNode.js";
import { SpinLatticeNode } from "../src/common/view/SpinLatticeNode.js";
import { DomainsModel } from "../src/domains/model/DomainsModel.js";
import { MagnetizationGraphNode } from "../src/domains/view/MagnetizationGraphNode.js";
import { SnapshotNode, SnapshotStripNode } from "../src/domains/view/SnapshotStripNode.js";
import { NeighborsModel } from "../src/neighbors/model/NeighborsModel.js";
import { LatticePicture, NeighborsLatticeNode } from "../src/neighbors/view/NeighborsLatticeNode.js";
import { TransitionModel } from "../src/transition/model/TransitionModel.js";
import { PeaksTableNode } from "../src/transition/view/PeaksTableNode.js";
import { SweepGraphNode } from "../src/transition/view/SweepGraphNode.js";
import { describeDisposalLeaks } from "./helpers/memoryLeak.js";

// Long-lived models shared by the view factories, as a screen would provide them.
const neighborsModel = new NeighborsModel();
const domainsModel = new DomainsModel();
const snapshot = domainsModel.takeSnapshot();
const transitionModel = new TransitionModel();
const label = new StringProperty("label");
const axis = { range: new Range(0, 1), tickSpacing: 0.5, decimalPlaces: 1 };

describeDisposalLeaks([
  { name: "TimeModel", create: () => new TimeModel(), idempotentDispose: true },
  { name: "NeighborsModel", create: () => new NeighborsModel() },
  { name: "DomainsModel", create: () => new DomainsModel() },
  { name: "TransitionModel", create: () => new TransitionModel() },
  { name: "SpinLatticeNode", create: () => new SpinLatticeNode(() => domainsModel.lattice, 100) },
  {
    name: "GraphFrameNode",
    create: () =>
      new GraphFrameNode({ width: 300, height: 200, xAxis: axis, yAxis: axis, xTitle: label, yTitle: label }),
  },
  { name: "LatticePicture", create: () => new LatticePicture(6, 300) },
  { name: "NeighborsLatticeNode", create: () => new NeighborsLatticeNode(neighborsModel, 300) },
  { name: "MagnetizationGraphNode", create: () => new MagnetizationGraphNode(domainsModel, 300, 200) },
  { name: "SnapshotNode", create: () => new SnapshotNode(snapshot, 90) },
  { name: "SnapshotStripNode", create: () => new SnapshotStripNode(domainsModel, 300) },
  { name: "SweepGraphNode", create: () => new SweepGraphNode(transitionModel, 300, 200) },
  { name: "PeaksTableNode", create: () => new PeaksTableNode(transitionModel, 300) },
]);

describe("composed TimeModel disposal", () => {
  it("DomainsModel disposes its timer", () => {
    const model = new DomainsModel();
    const spy = vi.spyOn(model.timer, "dispose");
    model.dispose();
    expect(spy).toHaveBeenCalledOnce();
  });
});
