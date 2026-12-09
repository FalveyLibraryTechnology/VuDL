"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Config_1 = __importDefault(require("../models/Config"));
const child_process_1 = require("child_process");
const fs = require("fs");
const tmp = require("tmp");
class TikaExtractor {
    static instance;
    config;
    constructor(config) {
        this.config = config;
    }
    static getInstance() {
        if (!TikaExtractor.instance) {
            TikaExtractor.instance = new TikaExtractor(Config_1.default.getInstance());
        }
        return TikaExtractor.instance;
    }
    extractText(data) {
        // Write the data to a temporary file:
        const tmpobj = tmp.fileSync();
        const filename = tmpobj.name;
        fs.writeSync(tmpobj.fd, data);
        const javaPath = this.config.javaPath;
        const tikaPath = this.config.tikaPath;
        const tikaConfig = this.config.tikaConfigFile ? `--config=${this.config.tikaConfigFile} ` : "";
        const tikaCommand = javaPath + " -jar " + tikaPath + " --text -eUTF8 " + tikaConfig + filename;
        const result = (0, child_process_1.execSync)(tikaCommand, { maxBuffer: Infinity }).toString();
        // Sometimes node.js hangs on to file handles longer than expected; let's empty
        // the file to free up disk space before deleting it, in case this happens:
        fs.truncateSync(filename, 0);
        fs.rmSync(filename); // clean up temp file; we're done now!
        return result;
    }
}
exports.default = TikaExtractor;
//# sourceMappingURL=TikaExtractor.js.map