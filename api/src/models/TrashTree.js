"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class TrashTree {
    _rootPid;
    _orphanedNodes = [];
    needsOrphanCheck = false;
    rootNodes = [];
    nodeIndex = {};
    constructor(rootPid) {
        this._rootPid = rootPid;
    }
    linkParentsToNode(node, parentList) {
        for (const parentPid of parentList) {
            const parentNode = this.nodeIndex[parentPid] ?? null;
            if (parentNode !== null) {
                node.linkParentNode(parentNode);
            }
        }
    }
    getMissingParentPidsForNode(node) {
        // We need to account for not just parents within the tree, but also the root PID;
        // the root does not exist within the PID, but not having a node object for it is not
        // a problem.
        return node.missingParentNodePids.filter((x) => x !== this._rootPid);
    }
    addNode(node) {
        this.nodeIndex[node.pid] = node;
        if (node.parentPids.includes(this._rootPid)) {
            this.rootNodes.push(node);
        }
        this.linkParentsToNode(node, node.parentPids);
        if (this.getMissingParentPidsForNode(node).length > 0) {
            this._orphanedNodes.push(node);
        }
        this.needsOrphanCheck = this._orphanedNodes.length > 0;
    }
    addNodes(nodes) {
        for (const node of nodes) {
            this.addNode(node);
        }
    }
    removeLeafNode(node) {
        // Make sure internal indexing is up to date first:
        this.reuniteOrphans();
        const indexedNode = this.nodeIndex[node.pid] ?? null;
        if (indexedNode === null) {
            throw new Error("Unrecognized node provided.");
        }
        if (indexedNode.childNodes.length > 0) {
            throw new Error(`${node.pid} is not a leaf node!`);
        }
        for (const parent of indexedNode.parentNodes) {
            parent.removeChildByPid(node.pid);
        }
        this._orphanedNodes = this._orphanedNodes.filter((x) => x.pid !== node.pid);
        this.rootNodes = this.rootNodes.filter((x) => x.pid !== node.pid);
        delete this.nodeIndex[node.pid];
    }
    getNextLeaf() {
        // Make sure internal indexing is up to date first:
        this.reuniteOrphans();
        for (const node of this.rootNodes) {
            return node.firstLeaf;
        }
        return null;
    }
    reuniteOrphans() {
        if (!this.needsOrphanCheck) {
            return;
        }
        this._orphanedNodes = this._orphanedNodes.filter((node) => {
            const missingNodes = this.getMissingParentPidsForNode(node);
            this.linkParentsToNode(node, missingNodes);
            return missingNodes.length === 0 ? false : this.getMissingParentPidsForNode(node).length > 0;
        });
        this.needsOrphanCheck = false;
    }
    get orphanedNodes() {
        this.reuniteOrphans();
        return this._orphanedNodes;
    }
    get rootPid() {
        return this._rootPid;
    }
}
exports.default = TrashTree;
//# sourceMappingURL=TrashTree.js.map