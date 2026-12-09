"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const path = require("path");
const VideoFile_1 = __importDefault(require("./VideoFile"));
class VideoOrder {
    list = [];
    constructor(list) {
        this.list = list;
    }
    static fromJob(job) {
        let pattern = job.dir + "/*.{avi,mkv,mov,mp4}";
        const options = { nocase: true };
        // Special case for Windows -- we need to account for drive letters:
        const colonIndex = pattern.indexOf(":");
        if (colonIndex > -1) {
            options.root = pattern.substring(0, colonIndex + 2);
            pattern = pattern.substring(colonIndex + 1);
        }
        // Sort by filename, and keep only one video per base filename, picking
        // the "highest-valued" extension based on the provided map.
        const filenameMap = {};
        const extensionPriorityMap = {
            avi: 3,
            mkv: 4,
            mov: 2,
            mp4: 1,
        };
        glob.sync(pattern, options).forEach((filename) => {
            const ext = filename.substring(filename.lastIndexOf(".") + 1).toLowerCase();
            const baseFilename = path.basename(filename, ext);
            const priorFilename = filenameMap[baseFilename] ?? ".";
            const priorExt = priorFilename.substring(priorFilename.lastIndexOf(".") + 1).toLowerCase();
            const priority = extensionPriorityMap[ext] ?? 0;
            const priorPriority = extensionPriorityMap[priorExt] ?? 0;
            if (priority > priorPriority) {
                filenameMap[baseFilename] = filename;
            }
        });
        const list = Object.values(filenameMap).map(function (video) {
            return VideoFile_1.default.build(path.basename(video), job.dir);
        });
        return new VideoOrder(list);
    }
    static fromRaw(raw) {
        const list = raw.map(function (list) {
            return VideoFile_1.default.fromRaw(list);
        });
        return new VideoOrder(list);
    }
    raw() {
        return this.list.map(function (file) {
            return file.raw();
        });
    }
}
exports.default = VideoOrder;
//# sourceMappingURL=VideoOrder.js.map