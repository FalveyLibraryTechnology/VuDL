"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("./Config"));
const Fedora_1 = __importDefault(require("../services/Fedora"));
const FedoraDatastreamDetails_1 = __importDefault(require("./FedoraDatastreamDetails"));
const MetadataExtractor_1 = __importDefault(require("../services/MetadataExtractor"));
const TikaExtractor_1 = __importDefault(require("../services/TikaExtractor"));
class FedoraDataCollection {
    metadata;
    pid;
    fedoraDetails;
    fedoraDatastreams;
    parents = [];
    datastreamDetails;
    config;
    constructor(pid, metadata, fedoraDetails, fedoraDatastreams, fedora, extractor, tika, config) {
        this.pid = pid;
        this.metadata = metadata;
        this.fedoraDetails = fedoraDetails;
        this.fedoraDatastreams = fedoraDatastreams;
        this.datastreamDetails = new FedoraDatastreamDetails_1.default(this, fedora, extractor, tika);
        this.config = config;
    }
    static build(pid, metadata = {}, fedoraDetails = {}, fedoraDatastreams = [], fedora = null, extractor = null, tika = null, config = null) {
        return new FedoraDataCollection(pid, metadata, fedoraDetails, fedoraDatastreams, fedora ?? Fedora_1.default.getInstance(), extractor ?? MetadataExtractor_1.default.getInstance(), tika ?? TikaExtractor_1.default.getInstance(), config ?? Config_1.default.getInstance());
    }
    addParent(parent) {
        this.parents.push(parent);
    }
    getAllHierarchyTops() {
        // If we have no parents, we ARE the top:
        if (this.parents.length === 0) {
            return [this];
        }
        // If one of our parents is the root, we ARE the top:
        for (let i = 0; i < this.parents.length; i++) {
            if (this.config.topLevelPids.includes(this.parents[i].pid)) {
                return [this];
            }
        }
        // Otherwise, let's collect data from our parents:
        const tops = [];
        for (const parent of this.parents) {
            for (const top of parent.getAllHierarchyTops()) {
                if (!tops.includes(top)) {
                    tops.push(top);
                }
            }
        }
        return tops;
    }
    /**
     * Create a flattened list of all PIDs "above" the current one.
     */
    getAllParents() {
        const results = [];
        this.parents.forEach((parent) => {
            const parentPids = [parent.pid].concat(parent.getAllParents());
            parentPids.forEach((pid) => {
                if (!results.includes(pid)) {
                    results.push(pid);
                }
            });
        });
        return results;
    }
    /**
     * Return a tree of parent nodes useful for generating breadcrumb trails.
     */
    getParentTree() {
        return {
            pid: this.pid,
            title: this.title,
            parents: this.parents.map(function (parent) {
                return parent.getParentTree();
            }),
        };
    }
    async getThumbnailHash(type) {
        const hashes = (await this.datastreamDetails.getThumbnails()).hasMessageDigest ?? [];
        for (const hash of hashes) {
            const parts = hash.split(":");
            if ((parts[1] ?? "") === type && typeof parts[2] !== "undefined") {
                return parts[2];
            }
        }
        return null;
    }
    async getFitsValueAsArray(name) {
        const fitsData = await this.datastreamDetails.getFitsData();
        return fitsData[name] ?? [];
    }
    async getFitsValueAsString(name) {
        const fitsData = await this.datastreamDetails.getFitsData();
        if (typeof fitsData[name] === "undefined") {
            return null;
        }
        return fitsData[name][0] ?? null;
    }
    async getFileSize() {
        return await this.getFitsValueAsString("size");
    }
    async getFullText() {
        let fullText = [];
        const rawFullText = await this.datastreamDetails.getFullText();
        for (const current in rawFullText) {
            fullText = fullText.concat(rawFullText[current]);
        }
        return fullText.map((str) => {
            // Normalize whitespace:
            return str.replace(/\s+/g, " ");
        });
    }
    async getImageHeight() {
        return await this.getFitsValueAsString("imageHeight");
    }
    async getImageWidth() {
        return await this.getFitsValueAsString("imageWidth");
    }
    async getLicense() {
        const license = await this.datastreamDetails.getLicense();
        return license.url[0] ?? null;
    }
    async getMimeType() {
        return await this.getFitsValueAsArray("mimetype");
    }
    get models() {
        // Separate identifier from URI prefix
        return (this.fedoraDetails.hasModel ?? []).map((model) => {
            return model.split("/").pop();
        });
    }
    get sequences() {
        return this.fedoraDetails.sequence ?? [];
    }
    get sortOn() {
        if ((this.fedoraDetails?.sortOn ?? []).length > 0) {
            return this.fedoraDetails.sortOn[0];
        }
        return "title";
    }
    get state() {
        if ((this.fedoraDetails?.state ?? []).length > 0) {
            return this.fedoraDetails.state[0];
        }
        return "Unknown";
    }
    get title() {
        return (this.metadata["dc:title"] ?? [])[0] ?? "";
    }
}
exports.default = FedoraDataCollection;
//# sourceMappingURL=FedoraDataCollection.js.map