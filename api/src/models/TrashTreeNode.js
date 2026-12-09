"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class TrashTreeNode {
    _pid;
    _parentPids;
    _parentNodes = {};
    _childNodes = [];
    constructor(pid, parentPids) {
        this._pid = pid;
        this._parentPids = parentPids;
    }
    addChild(node) {
        if (!node.parentPids.includes(this._pid)) {
            throw new Error("Cannot add child who does not recognize parent node");
        }
        if (!this.hasChildPid(node.pid)) {
            this._childNodes.push(node);
        }
    }
    hasChildPid(pid) {
        return this._childNodes.filter((node) => node.pid === pid).length > 0;
    }
    removeChildByPid(pid) {
        this._childNodes = this._childNodes.filter((node) => node.pid !== pid);
    }
    get childNodes() {
        return this._childNodes;
    }
    get firstLeaf() {
        // If we have children, pick a leaf from among them; otherwise, we are the leaf!
        for (const node of this._childNodes) {
            return node.firstLeaf;
        }
        return this;
    }
    linkParentNode(node) {
        if (this.parentPids.includes(node.pid)) {
            this._parentNodes[node.pid] = node;
            node.addChild(this);
        }
        else {
            throw new Error(`Unexpected parent PID: ${node.pid}`);
        }
    }
    get parentNodes() {
        return Object.values(this._parentNodes);
    }
    get pid() {
        return this._pid;
    }
    get parentPids() {
        return this._parentPids;
    }
    get missingParentNodePids() {
        const existingNodes = Object.keys(this._parentNodes);
        return this.parentPids.filter((x) => !existingNodes.includes(x));
    }
}
exports.default = TrashTreeNode;
//# sourceMappingURL=TrashTreeNode.js.map