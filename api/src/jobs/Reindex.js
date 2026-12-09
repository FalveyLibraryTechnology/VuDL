"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const Solr_1 = __importDefault(require("../services/Solr"));
class Reindex {
    async run(job) {
        console.log("Reindexing...", job?.data);
        if (typeof job?.data?.file === "undefined") {
            throw new Error("No file provided!");
        }
        const solr = Solr_1.default.getInstance();
        const result = await solr.reindexFromFile(Config_1.default.getInstance().solrCore, job.data.file);
        if (result.statusCode !== 200) {
            const msg = `Problem reindexing from ${job.data.file}: ` +
                (((result.body ?? {}).error ?? {}).msg ?? "unspecified error");
            console.error(msg);
            throw new Error(msg);
        }
    }
}
exports.default = Reindex;
//# sourceMappingURL=Reindex.js.map