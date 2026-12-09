"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const FedoraObject_1 = require("../models/FedoraObject");
const FedoraCatalog_1 = __importDefault(require("./FedoraCatalog"));
const MetadataExtractor_1 = __importDefault(require("./MetadataExtractor"));
const xmlescape = require("xml-escape");
class DatastreamManager {
    static instance;
    fedoraCatalog;
    config;
    constructor(fedoraCatalog, config) {
        this.config = config;
        this.fedoraCatalog = fedoraCatalog;
    }
    static getInstance() {
        if (!DatastreamManager.instance) {
            DatastreamManager.instance = new DatastreamManager(FedoraCatalog_1.default.getInstance(), Config_1.default.getInstance());
        }
        return DatastreamManager.instance;
    }
    async getMetadata(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const xml = await fedoraObject.getDatastreamMetadata(stream);
        return xml;
    }
    async getMimeType(pid, stream) {
        const metadataExtractor = MetadataExtractor_1.default.getInstance();
        const xml = await this.getMetadata(pid, stream);
        const ebuNode = metadataExtractor.extractEbuCore(xml, "//ebucore:hasMimeType");
        return ebuNode?.hasMimeType?.[0] || "";
    }
    async downloadBuffer(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        return await fedoraObject.getDatastreamAsBuffer(stream);
    }
    async uploadFile(pid, stream, filepath, mimeType) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        if (this.hasValidMimeType(stream, mimeType)) {
            try {
                await fedoraObject.updateDatastreamFromFile(filepath, stream, mimeType);
            }
            catch (error) {
                console.error(error);
                if (error?.name === "HttpError" && error.statusCode === 410) {
                    await fedoraObject.deleteDatastreamTombstone(stream);
                    await fedoraObject.updateDatastreamFromFile(filepath, stream, mimeType);
                }
            }
        }
        else {
            throw new Error(`Invalid mime type: ${mimeType}`);
        }
    }
    async uploadLicense(pid, stream, licenseKey) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        await fedoraObject.modifyLicense(stream, licenseKey);
    }
    async uploadAgents(pid, stream, agents) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const xml = await fedoraObject.getDatastream(stream, true);
        const metadataExtractor = MetadataExtractor_1.default.getInstance();
        const agentsAttributes = xml
            ? metadataExtractor.extractAgentsAttributes(xml)
            : { createDate: "", modifiedDate: "", recordStatus: "" };
        await fedoraObject.modifyAgents(stream, agents, agentsAttributes);
    }
    async uploadDublinCoreMetadata(pid, stream, metadata) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        // The metadata must always include the current PID:
        if (typeof metadata["dc:identifier"] === "undefined") {
            metadata["dc:identifier"] = [pid];
        }
        else if (!metadata["dc:identifier"].includes(pid)) {
            metadata["dc:identifier"].push(pid);
        }
        let contents = "";
        for (const field in metadata) {
            const xmlize = (value) => {
                return `  <${field}>${xmlescape(value)}</${field}>\n`;
            };
            contents += metadata[field].map(xmlize).join("");
        }
        // Format an XML document and save it to the repository:
        const xml = '<oai_dc:dc xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.openarchives.org/OAI/2.0/oai_dc/ http://www.openarchives.org/OAI/2.0/oai_dc.xsd">' +
            "\n" +
            contents +
            "</oai_dc:dc>\n";
        await fedoraObject.modifyDatastream(stream, { mimeType: "text/xml" }, xml);
        // Extract a title from the metadata and use it as the Fedora label:
        const title = (metadata["dc:title"] ?? [""])[0] ?? "";
        await fedoraObject.modifyObjectLabel(title);
    }
    async uploadProcessMetadata(pid, stream, metadata) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const tasks = (metadata.tasks ?? [])
            .map((task) => {
            return `    <DIGIPROVMD:task ID="${task.id ?? 1}">
        <DIGIPROVMD:task_label>${task.label ?? ""}</DIGIPROVMD:task_label>
        <DIGIPROVMD:task_description>${task.description ?? ""}</DIGIPROVMD:task_description>
        <DIGIPROVMD:task_sequence>${task.sequence ?? 1}</DIGIPROVMD:task_sequence>
        <DIGIPROVMD:task_individual>${task.individual ?? ""}</DIGIPROVMD:task_individual>
        <DIGIPROVMD:tool>
        <DIGIPROVMD:tool_label>${task.toolLabel ?? ""}</DIGIPROVMD:tool_label>
        <DIGIPROVMD:tool_description>${task.toolDescription ?? ""}</DIGIPROVMD:tool_description>
        <DIGIPROVMD:tool_make>${task.toolMake ?? ""}</DIGIPROVMD:tool_make>
        <DIGIPROVMD:tool_version>${task.toolVersion ?? ""}</DIGIPROVMD:tool_version>
        <DIGIPROVMD:tool_serial_number>${task.toolSerialNumber ?? ""}</DIGIPROVMD:tool_serial_number>
        </DIGIPROVMD:tool>
    </DIGIPROVMD:task>\n`;
        })
            .join("");
        // Format an XML document and save it to the repository:
        const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<DIGIPROVMD:DIGIPROVMD xmlns:DIGIPROVMD="http://www.loc.gov/PMD">\n' +
            tasks +
            `    <DIGIPROVMD:process_creator>${xmlescape(metadata.processCreator ?? "")}</DIGIPROVMD:process_creator>\n` +
            `    <DIGIPROVMD:process_datetime>${xmlescape(metadata.processDateTime ?? "")}</DIGIPROVMD:process_datetime>\n` +
            `    <DIGIPROVMD:process_label>${xmlescape(metadata.processLabel ?? "")}</DIGIPROVMD:process_label>\n` +
            `    <DIGIPROVMD:process_organization>${xmlescape(metadata.processOrganization ?? "")}</DIGIPROVMD:process_organization>\n` +
            "</DIGIPROVMD:DIGIPROVMD>";
        await fedoraObject.createOrModifyDatastream(stream, { mimeType: "text/xml" }, xml);
    }
    async getLicenseKey(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const xml = await fedoraObject.getDatastream(stream);
        const metadataExtractor = MetadataExtractor_1.default.getInstance();
        const license = metadataExtractor.extractLicense(xml) || "";
        const licenseMapping = Object.entries(this.config.licenses).find((configLicense) => {
            return configLicense[1]?.uri == license;
        });
        return licenseMapping?.[0] || "";
    }
    async getAgents(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const xml = await fedoraObject.getDatastream(stream);
        const metadataExtractor = MetadataExtractor_1.default.getInstance();
        return metadataExtractor.getAgents(xml);
    }
    async getProcessMetadata(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        const xml = await fedoraObject.getDatastream(stream);
        const metadataExtractor = MetadataExtractor_1.default.getInstance();
        return metadataExtractor.getProcessMetadata(xml);
    }
    async deleteDatastream(pid, stream) {
        const fedoraObject = FedoraObject_1.FedoraObject.build(pid);
        await fedoraObject.deleteDatastream(stream);
    }
    hasValidMimeType(stream, mimeType) {
        const mimeTypeHierarchy = mimeType.split("/");
        const allowedType = this.fedoraCatalog.getDatastreamMimetypes()?.[stream]?.mimetype?.allowedType;
        const allowedSubtypes = this.fedoraCatalog.getDatastreamMimetypes()?.[stream]?.mimetype?.allowedSubtypes;
        if (mimeTypeHierarchy.length == 2) {
            const [type, subtype] = mimeTypeHierarchy;
            return (allowedType &&
                allowedSubtypes &&
                (allowedType.includes(type) || allowedType.includes("*")) &&
                (allowedSubtypes.includes(subtype) || allowedSubtypes.includes("*")));
        }
        return false;
    }
}
exports.default = DatastreamManager;
//# sourceMappingURL=DatastreamManager.js.map