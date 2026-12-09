"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../types/pdfkit-augment.d.ts" />
const fs_1 = require("fs");
const PDFDocument = require("pdfkit");
const path = require("path");
const Config_1 = __importDefault(require("./Config"));
const child_process_1 = require("child_process");
const JobMetadata_1 = __importDefault(require("./JobMetadata"));
const ImageFile_1 = __importDefault(require("./ImageFile"));
const QueueManager_1 = __importDefault(require("../services/QueueManager"));
class Job {
    dir;
    name;
    _metadata = null;
    config;
    queue;
    constructor(dir, config, queue) {
        this.dir = dir.replace(/\/+$/, "");
        this.name = path.basename(dir);
        this.config = config;
        this.queue = queue;
    }
    static build(dir) {
        return new Job(dir, Config_1.default.getInstance(), QueueManager_1.default.getInstance());
    }
    async ingest() {
        const lockfile = this.metadata.ingestLockfile;
        if (this.metadata.published && !(0, fs_1.existsSync)(lockfile)) {
            (0, fs_1.closeSync)((0, fs_1.openSync)(lockfile, "w")); // touch
            this.queue.ingestJob(this.dir);
        }
    }
    raw() {
        return this.name;
    }
    getImage(fileName) {
        return ImageFile_1.default.build(this.dir + "/" + fileName);
    }
    async makeDerivatives() {
        const status = this.metadata.derivativeStatus;
        const lockfile = this.metadata.derivativeLockfile;
        if (status.expected > status.processed && !(0, fs_1.existsSync)(lockfile)) {
            (0, fs_1.closeSync)((0, fs_1.openSync)(lockfile, "w")); // touch
            this.queue.buildDerivatives(this.dir);
        }
    }
    async imagesToPdf(jpegs, pdf) {
        const pdfObj = new PDFDocument({ autoFirstPage: false });
        const stream = (0, fs_1.createWriteStream)(pdf);
        pdfObj.pipe(stream);
        for (const jpeg of jpegs) {
            const img = pdfObj.openImage(jpeg);
            pdfObj.addPage({ size: [img.width, img.height] }).image(img, 0, 0);
        }
        pdfObj.end();
        // Wait for the PDF to finish generating (i.e. for the write stream to be closed):
        await new Promise((resolve) => {
            stream.on("finish", function () {
                resolve();
            });
        });
    }
    async getLargeJpegs() {
        const pages = this.metadata.order.pages;
        const jpegs = [];
        for (const i in pages) {
            const image = ImageFile_1.default.build(this.dir + "/" + pages[i].filename);
            jpegs[i] = await image.derivative("LARGE");
        }
        return jpegs;
    }
    async generatePdf() {
        const filename = this.dir + "/pages.pdf";
        const jpegs = await this.getLargeJpegs();
        await this.imagesToPdf(jpegs, filename);
        if (!(0, fs_1.existsSync)(filename)) {
            throw new Error("Problem generating PDF: " + filename);
        }
        const ocrmypdf = this.config.ocrmypdfPath;
        if (ocrmypdf) {
            const ocrmypdfCommand = ocrmypdf + " " + filename + " " + filename;
            (0, child_process_1.execSync)(ocrmypdfCommand);
        }
        const stats = (0, fs_1.statSync)(filename);
        if (stats.size < 1) {
            throw new Error("Empty PDF generated: " + filename);
        }
        return filename;
    }
    get metadata() {
        if (this._metadata === null) {
            this._metadata = new JobMetadata_1.default(this);
        }
        return this._metadata;
    }
}
exports.default = Job;
//# sourceMappingURL=Job.js.map