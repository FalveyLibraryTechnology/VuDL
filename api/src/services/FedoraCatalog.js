"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const Solr_1 = __importDefault(require("./Solr"));
class FedoraCatalog {
    static instance;
    config;
    solr;
    constructor(config, solr) {
        this.config = config;
        this.solr = solr;
    }
    static getInstance() {
        if (!FedoraCatalog.instance) {
            FedoraCatalog.instance = new FedoraCatalog(Config_1.default.getInstance(), Solr_1.default.getInstance());
        }
        return FedoraCatalog.instance;
    }
    async getCompleteCatalog() {
        const { models, licenses, agentDefaults, agentRoles, agentTypes, processMetadataDefaults, toolPresets, topLevelPids, vufindUrl, } = this.config;
        return {
            agents: {
                defaults: agentDefaults,
                roles: agentRoles,
                types: agentTypes,
            },
            dublinCoreFields: this.getDublinCoreFields(),
            favoritePids: await this.getFavoritePids(),
            trashPid: this.config.trashPid,
            models,
            licenses,
            toolPresets,
            topLevelPids,
            processMetadataDefaults,
            vufindUrl,
        };
    }
    getModelCatalog() {
        return Object.keys(this.config.models);
    }
    getDatastreamCatalog() {
        return Object.values(this.config.models).reduce((acc, model) => {
            return [...acc, ...Object.keys(model.datastreams)];
        }, []);
    }
    getDatastreamMimetypes() {
        return Object.values(this.config.models).reduce((acc, model) => {
            return { ...acc, ...model.datastreams };
        }, {});
    }
    getDublinCoreFields() {
        return this.config.dublinCoreFields;
    }
    async getFavoritePids() {
        const pids = this.config.favoritePids;
        const result = {};
        if (pids.length > 0) {
            const query = pids
                .map((pid) => {
                return `id:"${pid.replace(/["]/g, "")}"`;
            })
                .join(" OR ");
            const solrResponse = await this.solr.query(this.config.solrCore, query, {
                fl: "id,title",
                rows: pids.length.toString(),
            });
            const docs = solrResponse?.body?.response?.docs ?? [];
            const titleMap = {};
            docs.forEach((doc) => {
                titleMap[doc.id] = `${doc.title ?? "-"} [${doc.id}]`;
            });
            pids.forEach((pid) => {
                result[pid] = titleMap[pid] ?? pid;
            });
        }
        return result;
    }
}
exports.default = FedoraCatalog;
//# sourceMappingURL=FedoraCatalog.js.map