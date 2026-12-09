"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http = require("needle");
const Config_1 = __importDefault(require("../models/Config"));
const SolrCache_1 = __importDefault(require("./SolrCache"));
const fs_1 = require("fs");
class Solr {
    static instance;
    cache;
    baseUrl;
    constructor(baseUrl, cache) {
        this.baseUrl = baseUrl;
        this.cache = cache;
    }
    static getInstance() {
        if (!Solr.instance) {
            Solr.instance = new Solr(Config_1.default.getInstance().solrUrl, SolrCache_1.default.getInstance());
        }
        return Solr.instance;
    }
    /**
     * Make request to Solr
     */
    _request(method = "get", _path = "/", data = null, options = {}, log = false) {
        const path = _path[0] == "/" ? _path.slice(1) : _path;
        const url = this.baseUrl + "/" + path;
        if (log) {
            console.log(method, url, data);
        }
        return http(method, url, data, options);
    }
    async query(core, solrQuery, queryParams = {}, log = false) {
        const formatter = ([key, val]) => {
            return "&" + encodeURIComponent(key) + "=" + encodeURIComponent(val);
        };
        const extras = Object.entries(queryParams).map(formatter).join("");
        return this._request("get", core + "/select?q=" + encodeURIComponent(solrQuery) + extras, null, {}, log);
    }
    async deleteRecord(core, pid) {
        // Strip double quotes from PID -- they should never be present, and it protects
        // against malicious query manipulation.
        const data = JSON.stringify({ delete: { query: 'id:"' + pid.replace(/["]/g, "") + '"' } });
        this.cache.purgeFromCacheIfEnabled(pid);
        return this.updateSolr(core, data);
    }
    async indexRecord(core, _data) {
        const data = JSON.stringify({ add: { doc: _data } });
        this.cache.writeToCacheIfEnabled(_data.id, data);
        return this.updateSolr(core, data);
    }
    async reindexFromFile(core, filename) {
        const data = (0, fs_1.readFileSync)(filename).toString();
        return this.updateSolr(core, data);
    }
    async updateSolr(core, data) {
        const headers = {
            headers: { "Content-Type": "application/json" },
        };
        return this._request("post", core + "/update?commit=true", data, headers);
    }
}
exports.default = Solr;
//# sourceMappingURL=Solr.js.map