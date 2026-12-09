"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Fedora_1 = require("./Fedora");
const Config_1 = __importDefault(require("../models/Config"));
const FedoraDataCollection_1 = __importDefault(require("../models/FedoraDataCollection"));
const MetadataExtractor_1 = __importDefault(require("./MetadataExtractor"));
const TikaExtractor_1 = __importDefault(require("./TikaExtractor"));
const SolrCache_1 = __importDefault(require("./SolrCache"));
class FedoraDataCollector {
    static instance;
    fedora;
    extractor;
    config;
    tika;
    cache;
    constructor(fedora, extractor, config, tika, cache) {
        this.fedora = fedora;
        this.extractor = extractor;
        this.config = config;
        this.tika = tika;
        this.cache = cache;
    }
    static getInstance() {
        if (!FedoraDataCollector.instance) {
            FedoraDataCollector.instance = new FedoraDataCollector(Fedora_1.Fedora.getInstance(), MetadataExtractor_1.default.getInstance(), Config_1.default.getInstance(), TikaExtractor_1.default.getInstance(), SolrCache_1.default.getInstance());
        }
        return FedoraDataCollector.instance;
    }
    async getObjectData(pid) {
        const cachedRecord = this.cache.getDocumentFromCache(pid);
        let metadata;
        let fedoraDetails;
        let fedoraDatastreams;
        if (cachedRecord === false) {
            // Use Fedora to get data
            const DCPromise = this.fedora.getDublinCore(pid);
            const RDFPromise = this.fedora.getRdf(pid);
            const [DC, RDF] = await Promise.all([DCPromise, RDFPromise]);
            metadata = this.extractor.extractMetadata(DC);
            fedoraDetails = this.extractor.extractFedoraDetails(RDF);
            fedoraDatastreams = this.extractor.extractFedoraDatastreams(RDF);
        }
        else {
            // Parse data out of local cache (reversing work done by Solr indexer)
            metadata = {};
            fedoraDetails = {};
            const keys = Object.keys(cachedRecord);
            keys.forEach((key) => {
                const keyParts = key.split(".");
                if (keyParts.length < 2) {
                    return;
                }
                if (keyParts[0] === "dc") {
                    metadata[key.replace(".", ":").replace("_txt_mv", "")] = cachedRecord[key];
                }
                else if (keyParts[0] === "fgs" || keyParts[0] === "relsext") {
                    fedoraDetails[keyParts[1].replace("_txt_mv", "")] = cachedRecord[key];
                }
            });
            fedoraDatastreams = cachedRecord.datastream_str_mv ?? [];
        }
        return new FedoraDataCollection_1.default(pid, metadata, fedoraDetails, fedoraDatastreams, this.fedora, this.extractor, this.tika, this.config);
    }
    /**
     * Retrieve an object including parent data
     *
     * @param pid Object ID to retrieve
     * @param shallow True to load immediate parents only; false to load entire hierarchy
     * @returns Object data including requested parents
     */
    async getHierarchy(pid, shallow = false) {
        const result = await this.getObjectData(pid);
        // Create promises to retrieve parents asynchronously...
        const promises = (result.fedoraDetails.isMemberOf ?? []).map(async (resource) => {
            const parentPid = resource.split("/").pop();
            const parent = shallow ? await this.getObjectData(parentPid) : await this.getHierarchy(parentPid);
            result.addParent(parent);
        });
        // Now wait for the promises to complete before we return results, so
        // nothing happens out of order.
        await Promise.all(promises);
        return result;
    }
}
exports.default = FedoraDataCollector;
//# sourceMappingURL=FedoraDataCollector.js.map