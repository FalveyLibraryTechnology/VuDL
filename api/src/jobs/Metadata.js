"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const Config_1 = __importDefault(require("../models/Config"));
const FedoraObject_1 = require("../models/FedoraObject");
const FedoraObjectFactory_1 = __importDefault(require("../services/FedoraObjectFactory"));
class MetadataProcessor {
    pid;
    config;
    objectFactory;
    constructor(pid, config, objectFactory) {
        this.config = config;
        this.objectFactory = objectFactory;
        this.pid = pid;
    }
    static build(pid) {
        return new MetadataProcessor(pid, Config_1.default.getInstance(), FedoraObjectFactory_1.default.getInstance());
    }
    async addMasterMetadataDatastream() {
        const fedoraObject = FedoraObject_1.FedoraObject.build(this.pid, null, this.config);
        // Stream the MASTER datastream directly to a temporary file to avoid
        // buffering very large files into memory, then run FITS on that file.
        const contentPath = await fedoraObject.downloadDatastreamToTempFile("MASTER");
        await fedoraObject.addMasterMetadataDatastream(contentPath);
        fs.truncateSync(contentPath, 0);
        fs.rmSync(contentPath);
        // FITS XML will have been generated in /tmp as a side-effect; clean it up:
        fs.truncateSync(contentPath + ".fits.xml", 0);
        fs.rmSync(contentPath + ".fits.xml");
    }
    async run() {
        await this.addMasterMetadataDatastream();
    }
}
class Metadata {
    async run(job) {
        console.log("Adding metadata...", job.data);
        const handler = MetadataProcessor.build(job.data.pid);
        await handler.run();
    }
}
exports.default = Metadata;
//# sourceMappingURL=Metadata.js.map