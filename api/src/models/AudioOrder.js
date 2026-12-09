"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const path = require("path");
const AudioFile_1 = __importDefault(require("./AudioFile"));
class AudioOrder {
    list = [];
    constructor(list) {
        this.list = list;
    }
    static fromJob(job) {
        let pattern = job.dir + "/*.flac";
        const options = { nocase: true };
        // Special case for Windows -- we need to account for drive letters:
        const colonIndex = pattern.indexOf(":");
        if (colonIndex > -1) {
            options.root = pattern.substring(0, colonIndex + 2);
            pattern = pattern.substring(colonIndex + 1);
        }
        const list = glob.sync(pattern, options).map(function (flac) {
            return AudioFile_1.default.build(path.basename(flac), job.dir);
        });
        return new AudioOrder(list);
    }
    static fromRaw(raw) {
        const list = raw.map(function (list) {
            return AudioFile_1.default.fromRaw(list);
        });
        return new AudioOrder(list);
    }
    raw() {
        return this.list.map(function (audiofile) {
            return audiofile.raw();
        });
    }
}
exports.default = AudioOrder;
//# sourceMappingURL=AudioOrder.js.map