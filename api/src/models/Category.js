"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Category = void 0;
const fs = require("fs");
const glob = require("glob");
const ini = require("ini"); // returns <any>
const path = require("path");
const Job_1 = __importDefault(require("./Job"));
class Category {
    jobs = [];
    name;
    dir;
    constructor(dir) {
        this.dir = dir;
        this.name = path.basename(dir);
        this.jobs = glob.sync(dir + "/*/").map(function (dir) {
            return Job_1.default.build(dir);
        });
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    get ini() {
        const iniFile = this.dir + "/batch-params.ini";
        const rawIni = fs.existsSync(iniFile) ? fs.readFileSync(iniFile, "utf-8") : "";
        return ini.parse(rawIni);
    }
    get supportsOcr() {
        const setting = (this.ini.ocr ?? {}).ocr ?? false;
        return typeof setting === "boolean" ? setting : setting === "true";
    }
    get supportsPdfGeneration() {
        const setting = (this.ini.pdf ?? {}).generate ?? false;
        return typeof setting === "boolean" ? setting : setting === "true";
    }
    raw() {
        return {
            category: this.name,
            jobs: this.jobs.map(function (job) {
                return job.raw();
            }),
        };
    }
    get targetCollectionId() {
        return this.ini["collection"]["destination"];
    }
}
exports.Category = Category;
exports.default = Category;
//# sourceMappingURL=Category.js.map