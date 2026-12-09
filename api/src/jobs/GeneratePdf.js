"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfGenerator = void 0;
const fs = require("fs");
const Config_1 = __importDefault(require("../models/Config"));
const child_process_1 = require("child_process");
const FedoraObjectFactory_1 = __importDefault(require("../services/FedoraObjectFactory"));
const http = require("needle");
const PDFDocument = require("pdfkit");
const tmp = require("tmp");
const FedoraDataCollector_1 = __importDefault(require("../services/FedoraDataCollector"));
class PdfGenerator {
    pid;
    config;
    objectFactory;
    fedoraDataCollector;
    constructor(pid, config, objectFactory, fedoraDataCollector) {
        this.pid = pid;
        this.config = config;
        this.objectFactory = objectFactory;
        this.fedoraDataCollector = fedoraDataCollector;
    }
    static build(pid) {
        return new PdfGenerator(pid, Config_1.default.getInstance(), FedoraObjectFactory_1.default.getInstance(), FedoraDataCollector_1.default.getInstance());
    }
    hasPdfAlready(manifest) {
        const manifestJson = JSON.parse(manifest);
        const rendering = (manifestJson ?? {}).rendering ?? [];
        if (rendering.length === 0) {
            return false;
        }
        const renderingFormats = rendering.map((current) => {
            return current.format ?? "";
        });
        return renderingFormats.includes("application/pdf");
    }
    getLargeJpegs(manifest) {
        const manifestJson = JSON.parse(manifest);
        const canvases = (manifestJson ?? {}).items ?? [];
        return canvases.flatMap((canvas) => {
            const annotationPages = (canvas ?? {}).items ?? [];
            return annotationPages.flatMap((page) => {
                const annotations = (page ?? {}).items ?? [];
                return annotations
                    .filter((annotation) => annotation.body?.id)
                    .map((annotation) => {
                    // Convert IIIF Image Service endpoint to full-size image URL
                    const serviceId = annotation.body.id;
                    return serviceId + "/full/full/0/default.jpg";
                });
            });
        });
    }
    async generatePdf(jpegs) {
        const tmpobj = tmp.fileSync();
        const pdf = tmpobj.name;
        const pdfObj = new PDFDocument({ autoFirstPage: false });
        const stream = fs.createWriteStream(pdf);
        pdfObj.pipe(stream);
        for (const jpeg of jpegs) {
            const pageTmp = tmp.fileSync();
            const pageFile = pageTmp.name;
            const response = await http("get", jpeg);
            if (response.statusCode !== 200) {
                const msg = "Unexpected status code (" + response.statusCode + ") for " + jpeg;
                console.error(msg);
                throw new Error(msg);
            }
            fs.writeFileSync(pageFile, response.body);
            const img = pdfObj.openImage(pageFile);
            pdfObj.addPage({ size: [img.width, img.height] }).image(img, 0, 0);
            fs.truncateSync(pageFile, 0);
            fs.rmSync(pageFile);
        }
        pdfObj.end();
        // Wait for the PDF to finish generating (i.e. for the write stream to be closed):
        await new Promise((resolve) => {
            stream.on("finish", function () {
                resolve();
            });
        });
        // Now apply OCR:
        const ocrmypdf = this.config.ocrmypdfPath;
        if (ocrmypdf) {
            const ocrmypdfCommand = ocrmypdf + " " + pdf + " " + pdf;
            (0, child_process_1.execSync)(ocrmypdfCommand);
        }
        return pdf;
    }
    async addPdfToPid(pdf, state) {
        const documentList = await this.objectFactory.build("ListCollection", "Document List", state, this.pid);
        const pdfObject = await this.buildDocument(documentList, 1, state);
        await this.addDatastreamsToDocument(pdf, pdfObject);
    }
    async buildDocument(documentList, number, state) {
        const documentData = await this.objectFactory.build("PDFData", "PDF", state, documentList.pid);
        await documentData.addSequenceRelationship(documentList.pid, number);
        return documentData;
    }
    async addDatastreamsToDocument(pdf, documentData) {
        await documentData.addDatastreamFromFile(pdf, "MASTER", "application/pdf");
    }
    async run() {
        const manifestUrl = this.config.vufindUrl + "/Item/" + this.pid + "/Manifest";
        const response = await http("get", manifestUrl);
        if (response.statusCode !== 200) {
            const msg = "Unexpected " + response.statusCode + " status for " + manifestUrl;
            console.error(msg);
            throw new Error(msg);
        }
        const manifest = response.body;
        if (this.hasPdfAlready(manifest)) {
            console.log(this.pid + " already has a PDF; exiting early.");
            return;
        }
        const largeJpegs = this.getLargeJpegs(manifest);
        if (largeJpegs.length == 0) {
            console.log(this.pid + " contains no images; exiting early.");
            return;
        }
        const pdf = await this.generatePdf(largeJpegs);
        // Look up parent object state so newly-generated objects can match it:
        const fedoraData = await this.fedoraDataCollector.getObjectData(this.pid);
        await this.addPdfToPid(pdf, fedoraData.state);
        fs.truncateSync(pdf, 0);
        fs.rmSync(pdf);
    }
}
exports.PdfGenerator = PdfGenerator;
class GeneratePdf {
    async run(job) {
        const handler = PdfGenerator.build(job.data.pid);
        await handler.run();
    }
}
exports.default = GeneratePdf;
//# sourceMappingURL=GeneratePdf.js.map