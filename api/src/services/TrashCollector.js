"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const Fedora_1 = __importDefault(require("./Fedora"));
const FedoraDataCollector_1 = __importDefault(require("./FedoraDataCollector"));
const Solr_1 = __importDefault(require("./Solr"));
const TrashTree_1 = __importDefault(require("../models/TrashTree"));
const TrashTreeNode_1 = __importDefault(require("../models/TrashTreeNode"));
class TrashCollector {
    static instance;
    fedora;
    collector;
    solr;
    config;
    constructor(fedora, collector, solr, config) {
        this.fedora = fedora;
        this.collector = collector;
        this.solr = solr;
        this.config = config;
    }
    static getInstance() {
        if (!TrashCollector.instance) {
            TrashCollector.instance = new TrashCollector(Fedora_1.default.getInstance(), FedoraDataCollector_1.default.getInstance(), Solr_1.default.getInstance(), Config_1.default.getInstance());
        }
        return TrashCollector.instance;
    }
    static setInstance(collector) {
        TrashCollector.instance = collector;
    }
    /**
     * Check whether or not the provided PID is safe to purge.
     *
     * @param pid PID to check
     */
    async pidIsSafeToPurge(pid) {
        let data = null;
        try {
            data = await this.collector.getObjectData(pid);
        }
        catch (e) {
            // Special case: if an object was partially deleted but its tombstone wasn't purged, it will return a 410.
            // If this happens, we should go ahead and finish the job!
            if (e.message === "Unexpected status code: 410") {
                return true;
            }
            throw e;
        }
        // Only allow purging if the item is flagged as deleted in the system:
        return data?.fedoraDetails?.state?.[0] === "Deleted";
    }
    /**
     * Purge a single PID. Return true on success, false on failure (due to technical problem or ineligibility for purging)
     *
     * @param pid PID to purge
     */
    async purgePid(pid) {
        if (!(await this.pidIsSafeToPurge(pid))) {
            return false;
        }
        // We need to both mark the object as deleted AND delete its subsequent tombstone to fully reclaim space from Fedora:
        await this.fedora.deleteObject(pid);
        await this.fedora.deleteObjectTombstone(pid);
        return true;
    }
    /**
     * Purge a list of PIDs; return an array of PIDs that could NOT be deleted.
     *
     * @param pids PIDs to purge
     */
    async purgePids(pids) {
        const notDeleted = [];
        for (const pid of pids) {
            let result = false;
            try {
                result = await this.purgePid(pid);
            }
            catch (e) {
                console.error(e);
            }
            if (!result) {
                notDeleted.push(pid);
            }
        }
        return notDeleted;
    }
    /**
     * Check if a PID has children.
     *
     * @param pid PID to check
     * @param childrenToIgnore Child PIDs we don't care about (because they've been purged, but the index may not have caught up)
     */
    async pidHasChildren(pid, childrenToIgnore = []) {
        const childLimit = 100000;
        const result = await this.solr.query(this.config.solrCore, `hierarchy_all_parents_str_mv:"${pid}"`, {
            fl: "id",
            rows: childLimit.toString(),
        });
        if (result.statusCode !== 200) {
            throw new Error("Unexpected problem communicating with Solr.");
        }
        const response = result?.body?.response ?? {};
        if ((response?.numFound ?? 0) > childLimit) {
            throw new Error(`${pid} has too many children to analyze.`);
        }
        const docs = (response?.docs ?? []).filter((doc) => !childrenToIgnore.includes(doc.id));
        return docs.length > 0;
    }
    /**
     * Assemble a trash tree using Solr lookups.
     *
     * @param pid PID representing root of trash tree
     * @param pageSize Number of PIDs to retrieve from Solr at once
     */
    async getTrashTreeForPid(pid, pageSize = 100000) {
        const tree = new TrashTree_1.default(pid);
        let offset = 0;
        let numFound = 0;
        do {
            const result = await this.solr.query(this.config.solrCore, `hierarchy_all_parents_str_mv:"${pid}" AND fgs.state_txt_mv:"Deleted"`, { fl: "id,fedora_parent_id_str_mv", start: offset.toString(), rows: pageSize.toString() });
            if (result.statusCode !== 200) {
                throw new Error("Unexpected problem communicating with Solr.");
            }
            const deletedChildren = result?.body?.response ?? { numFound: 0, start: 0, docs: [] };
            numFound = deletedChildren.numFound ?? 0;
            for (const doc of deletedChildren.docs) {
                const node = new TrashTreeNode_1.default(doc.id, doc.fedora_parent_id_str_mv);
                tree.addNode(node);
            }
            offset += pageSize;
        } while (numFound > offset);
        return tree;
    }
    /**
     * Safely purge all deleted PIDs beneath a specified PID.
     *
     * @param pid PID containing deleted PIDs to purge
     */
    async purgeDeletedPidsInContainer(pid) {
        let tree;
        try {
            tree = await this.getTrashTreeForPid(pid);
        }
        catch (e) {
            console.error(e);
            return;
        }
        if (tree.orphanedNodes.length > 0) {
            console.error("Unexpected orphaned nodes found: " + tree.orphanedNodes.map((node) => node.pid).join(", "));
            return;
        }
        let nextLeaf;
        const purged = [];
        while ((nextLeaf = tree.getNextLeaf())) {
            try {
                if (await this.pidIsSafeToPurge(nextLeaf.pid)) {
                    // Double check the index to be absolutely sure the leaf is really a leaf.
                    if (await this.pidHasChildren(nextLeaf.pid, purged)) {
                        console.error(`${nextLeaf.pid} has unexpected children!`);
                        return;
                    }
                    await this.purgePid(nextLeaf.pid);
                    purged.push(nextLeaf.pid);
                    tree.removeLeafNode(nextLeaf);
                    console.log(`Purged ${nextLeaf.pid}`);
                }
                else {
                    console.error(`${nextLeaf.pid} is not safe to purge!`);
                    return;
                }
            }
            catch (e) {
                console.error(`Problem purging ${nextLeaf.pid} -- `, e);
                return;
            }
        }
        if (purged.length === 0) {
            console.log("Nothing found to delete.");
        }
    }
}
exports.default = TrashCollector;
//# sourceMappingURL=TrashCollector.js.map