"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const ImageFile_1 = __importDefault(require("../models/ImageFile"));
const JobMetadata_1 = __importDefault(require("../models/JobMetadata"));
const PageOrder_1 = __importDefault(require("../models/PageOrder"));
class Derivative {
    async run(job) {
        console.log(": build derivatives: " + job.data.dir);
        // For each page
        const order = PageOrder_1.default.fromJob(job.data);
        const generatingPromises = [];
        order.raw.forEach((page) => {
            // For each size
            const image = ImageFile_1.default.build(`${job.data.dir}/${page.filename}`);
            for (const size in image.sizes) {
                // Check and generate
                const p = image.derivative(size);
                generatingPromises.push(p);
            }
        });
        // Wait for all image generation
        await Promise.all(generatingPromises);
        // Delete lock file
        try {
            console.log(": build derivatives done");
            const metadata = new JobMetadata_1.default(job.data);
            fs.rmSync(metadata.derivativeLockfile);
        }
        catch {
            console.error("lock file not deleted: " + job.data.dir);
        }
    }
}
exports.default = Derivative;
//# sourceMappingURL=Derivative.js.map