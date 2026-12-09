"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const AbstractAVFile_1 = __importDefault(require("./AbstractAVFile"));
const Config_1 = __importDefault(require("./Config"));
class AudioFile extends AbstractAVFile_1.default {
    extensions = ["OGG", "MP3"];
    static build(filename, dir) {
        return new AudioFile(filename, dir, Config_1.default.getInstance());
    }
    static fromRaw(raw, config = null) {
        return new AudioFile(raw.filename, raw.label, config ?? Config_1.default.getInstance());
    }
}
exports.default = AudioFile;
//# sourceMappingURL=AudioFile.js.map