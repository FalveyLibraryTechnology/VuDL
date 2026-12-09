"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const AbstractAVFile_1 = __importDefault(require("./AbstractAVFile"));
const Config_1 = __importDefault(require("./Config"));
class VideoFile extends AbstractAVFile_1.default {
    extensions = ["MP4"];
    static build(filename, dir) {
        return new VideoFile(filename, dir, Config_1.default.getInstance());
    }
    static fromRaw(raw, config = null) {
        return new VideoFile(raw.filename, raw.label, config ?? Config_1.default.getInstance());
    }
    get mimeType() {
        const ext = this.filename.substring(this.filename.lastIndexOf(".") + 1).toLowerCase();
        const extMap = {
            avi: "video/x-msvideo",
            mkv: "video/x-matroska",
            mov: "video/quicktime",
        };
        return extMap[ext] ?? "video/" + ext;
    }
    get textTranscript() {
        const txtPath = this.derivativePath("txt");
        return fs.existsSync(txtPath) ? txtPath : null;
    }
    get vtt() {
        const vttPath = this.derivativePath("vtt");
        return fs.existsSync(vttPath) ? vttPath : null;
    }
}
exports.default = VideoFile;
//# sourceMappingURL=VideoFile.js.map