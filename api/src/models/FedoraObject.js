"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FedoraObject = void 0;
const fs = require("fs");
const xmlescape = require("xml-escape");
const Config_1 = __importDefault(require("./Config"));
const Fedora_1 = require("../services/Fedora");
const FedoraDataCollector_1 = __importDefault(require("../services/FedoraDataCollector"));
const child_process_1 = require("child_process");
const crypto = require("crypto");
class FedoraObject {
    pid;
    parentPid = null;
    title;
    config;
    fedora;
    logger;
    fedoraDataCollector;
    constructor(pid, config, fedora, fedoraDataCollector, logger = null) {
        this.pid = pid;
        this.config = config;
        this.fedora = fedora;
        this.logger = logger;
        this.fedoraDataCollector = fedoraDataCollector;
    }
    static build(pid, logger = null, config = null) {
        const fedora = Fedora_1.Fedora.getInstance();
        // Share logger with the Fedora service so we can send messages to the right place.
        if (logger) {
            fedora.setLogger(logger);
        }
        return new FedoraObject(pid, config ?? Config_1.default.getInstance(), fedora, FedoraDataCollector_1.default.getInstance(), logger);
    }
    get namespace() {
        return this.config.pidNamespace;
    }
    async addDatastream(id, params, data, expectedStatus = [201]) {
        this.log(params.logMessage ?? "Adding datastream " + id + " to " + this.pid + " with " + data.length + " bytes");
        await this.fedora.addDatastream(this.pid, id, params, data, expectedStatus);
    }
    async deleteDatastream(stream) {
        await this.fedora.deleteDatastream(this.pid, stream);
        await this.deleteDatastreamTombstone(stream);
    }
    async deleteDatastreamTombstone(stream) {
        await this.fedora.deleteDatastreamTombstone(this.pid, stream);
    }
    async computeDigestHeaderForFile(filename) {
        // Compute digest by streaming the file once (avoids loading the whole file into memory)
        const md5Hash = crypto.createHash("md5");
        const sha512Hash = crypto.createHash("sha512");
        await new Promise((resolve, reject) => {
            const rs = fs.createReadStream(filename);
            rs.on("data", (chunk) => {
                md5Hash.update(chunk);
                sha512Hash.update(chunk);
            });
            rs.on("end", () => resolve());
            rs.on("error", (err) => reject(err));
        });
        const md5 = md5Hash.digest("hex");
        const sha512 = sha512Hash.digest("hex");
        return `md5=${md5}, sha-512=${sha512}`;
    }
    async addDatastreamFromFile(filename, stream, mimeType) {
        // Create a fresh read stream for the upload
        const readStream = fs.createReadStream(filename);
        const digestHeader = await this.computeDigestHeaderForFile(filename);
        const params = {
            mimeType: mimeType,
            logMessage: "Initial Ingest addDatastream - " + stream,
        };
        await this.fedora.addDatastream(this.pid, stream, params, readStream, [201], digestHeader);
    }
    async updateDatastreamFromFile(filename, stream, mimeType) {
        await this.addDatastreamFromStringOrBuffer(fs.readFileSync(filename), stream, mimeType, [201, 204]);
    }
    async addDatastreamFromStringOrBuffer(contents, stream, mimeType, expectedStatus = [201]) {
        if (mimeType === "text/plain" && contents.length === 0) {
            contents = "\n"; // workaround for 500 error on empty OCR
        }
        const params = {
            mimeType: mimeType,
            logMessage: "Initial Ingest addDatastream - " + stream,
        };
        await this.addDatastream(stream, params, contents, expectedStatus);
    }
    async addMasterMetadataDatastream(filename) {
        const params = {
            mimeType: "text/xml",
            logMessage: "Initial Ingest addDatastream - MASTER-MD",
        };
        const fitsXml = this.fitsMasterMetadata(filename);
        // Check if MASTER-MD exists and delete it if it does
        try {
            const checkResponse = await this.fedora.getDatastream(this.pid, "MASTER-MD");
            if (checkResponse.statusCode === 200) {
                await this.deleteDatastream("MASTER-MD");
            }
        }
        catch {
            // No existing MASTER-MD to delete
        }
        await this.addDatastream("MASTER-MD", params, fitsXml, [201, 204]);
    }
    async addRelationship(subject, predicate, obj, isLiteral = false) {
        this.log("Adding relationship " + [subject, predicate, obj].join(" ") + " to " + this.pid);
        return this.fedora.addRelationship(this.pid, subject, predicate, obj, isLiteral);
    }
    async addModelRelationship(model) {
        return this.addRelationship("info:fedora/" + this.pid, "info:fedora/fedora-system:def/model#hasModel", "info:fedora/vudl-system:" + model);
    }
    async addParentRelationship(parentPid) {
        return this.addRelationship("info:fedora/" + this.pid, "info:fedora/fedora-system:def/relations-external#isMemberOf", "info:fedora/" + parentPid);
    }
    async addSequenceRelationship(parentPid, position) {
        return this.addRelationship("info:fedora/" + this.pid, "http://vudl.org/relationships#sequence", parentPid + "#" + position, true);
    }
    async modifyLicense(stream, licenseKey) {
        const licenses = this.config.licenses;
        const url = licenses[licenseKey]?.uri;
        const licenseXml = `
            <METS:rightsMD xmlns:METS="http://www.loc.gov/METS/" ID="0">
                <METS:mdRef xmlns:xlink="http://www.w3.org/1999/xlink" LOCTYPE="URL" MDTYPE="OTHER" MIMETYPE="text/html" OTHERMDTYPE="HTML" xlink:href="${xmlescape(url)}">
                </METS:mdRef>
            </METS:rightsMD>
        `;
        await this.addDatastreamFromStringOrBuffer(licenseXml, stream, "text/xml", [201, 204]);
    }
    async modifyAgents(stream, agents, agentsAttributes) {
        const { createDate, recordStatus } = agentsAttributes;
        const agentsXml = agents.reduce((acc, agent) => {
            const { role, type, name, notes } = agent;
            const notesXml = notes.reduce((acc, note) => {
                return acc + `<METS:note>${xmlescape(note)}</METS:note>`;
            }, "");
            const agentXml = `<METS:agent ROLE="${xmlescape(role)}" TYPE="${xmlescape(type)}"><METS:name>${xmlescape(name)}</METS:name>${notesXml.trim()}</METS:agent>`.trim();
            return acc + agentXml;
        }, "");
        const documentXml = `
            <?xml version="1.0" encoding="UTF-8"?>
            <METS:metsHdr xmlns:METS="http://www.loc.gov/METS/" CREATEDATE="${xmlescape(createDate || new Date().toISOString())}"${createDate ? ` LASTMODDATE="${xmlescape(new Date().toISOString())}"` : ""}${recordStatus ? ` RECORDSTATUS="${xmlescape(recordStatus)}"` : ""}>${agentsXml}</METS:metsHdr>
        `.trim();
        await this.addDatastreamFromStringOrBuffer(documentXml, stream, "text/xml", [201, 204]);
    }
    async addSortRelationship(sort) {
        return this.addRelationship("info:fedora/" + this.pid, "http://vudl.org/relationships#sortOn", sort, true);
    }
    async initialize(objectState, model, owner = "diglibEditor") {
        // Determine model type -- everything should be either data or a collection:
        let modelType = null;
        if (Object.values(this.config.collectionModels).indexOf("vudl-system:" + model) > -1) {
            modelType = "CollectionModel";
        }
        else if (Object.values(this.config.dataModels).indexOf("vudl-system:" + model) > -1) {
            modelType = "DataModel";
        }
        else {
            throw new Error("Unknown model type: " + model);
        }
        this.log("Creating object " + this.pid + " with models CoreModel, " + modelType + ", " + model);
        // Create the object in Fedora:
        await this.fedora.createContainer(this.pid, this.title, objectState, owner);
        // Add the three layers of models -- core (always), the type (data/collection), and the specific model
        await this.addModelRelationship("CoreModel");
        await this.addModelRelationship(modelType);
        await this.addModelRelationship(model);
        // Some collection types always have specific sort orders:
        switch (model) {
            case "ListCollection":
                await this.addSortRelationship("custom");
                break;
            case "FolderCollection":
            case "ResourceCollection":
                await this.addSortRelationship("title");
                break;
        }
        // Attach parent if present:
        if (this.parentPid !== null) {
            await this.addParentRelationship(this.parentPid);
        }
    }
    async getDatastream(datastream, treatMissingAsEmpty = false) {
        return this.fedora.getDatastreamAsString(this.pid, datastream, treatMissingAsEmpty);
    }
    async getDatastreamAsBuffer(datastream) {
        return this.fedora.getDatastreamAsBuffer(this.pid, datastream);
    }
    async downloadDatastreamToTempFile(datastream, treatMissingAsEmpty = false) {
        return this.fedora.downloadDatastreamToTempFile(this.pid, datastream, treatMissingAsEmpty);
    }
    async getDatastreamMetadata(datastream) {
        return await this.fedora.getRdf(`${this.pid}/${datastream}/fcr:metadata`);
    }
    fitsMasterMetadata(filename) {
        const targetXml = filename + ".fits.xml";
        if (!fs.existsSync(targetXml)) {
            const fitsCommand = this.config.fitsCommand + " -i " + filename + " -o " + targetXml;
            (0, child_process_1.execSync)(fitsCommand);
            if (!fs.existsSync(targetXml)) {
                throw new Error("FITS failed to create " + targetXml);
            }
        }
        return fs.readFileSync(targetXml).toString();
    }
    async putDatastream(id, params, data, expectedStatus) {
        if (typeof params.dsLabel !== "undefined" || typeof params.dsState !== "undefined") {
            throw new Error("Unsupported parameter(s) passed to putDatastream()");
        }
        this.log(params.logMessage ?? "");
        await this.fedora.putDatastream(this.pid, id, params.mimeType, expectedStatus, data);
    }
    async createOrModifyDatastream(id, params, data) {
        await this.putDatastream(id, params, data, [201, 204]);
    }
    async modifyDatastream(id, params, data) {
        await this.putDatastream(id, params, data, [204]);
    }
    async modifyObjectLabel(title) {
        await this.fedora.modifyObjectLabel(this.pid, title);
    }
    log(message) {
        if (this.logger && message.length > 0) {
            this.logger.info(message);
        }
    }
    async getSortOn() {
        return (await this.fedoraDataCollector.getObjectData(this.pid)).sortOn;
    }
}
exports.FedoraObject = FedoraObject;
//# sourceMappingURL=FedoraObject.js.map