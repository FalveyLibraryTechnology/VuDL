"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fs = require("fs");
const path = require("path");
const child_process_1 = require("child_process");
class AbstractAVFile {
    filename;
    extensions = [];
    dir;
    config;
    constructor(filename, dir, config) {
        this.filename = filename;
        this.dir = dir;
        this.config = config;
    }
    derivative(extension) {
        const deriv = this.derivativePath(extension);
        if (!fs.existsSync(deriv)) {
            const dir = path.dirname(deriv);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            if (this.extensions.includes(extension)) {
                const ffmpeg_path = this.config.ffmpegPath;
                if (ffmpeg_path) {
                    const ffmpegCommand = ffmpeg_path + " -i " + this.dir + "/" + this.filename + " " + deriv;
                    (0, child_process_1.execSync)(ffmpegCommand);
                    if (!fs.existsSync(deriv)) {
                        throw new Error("Problem generating " + deriv + " with " + ffmpeg_path);
                    }
                }
                else {
                    throw new Error("ffmpeg not configured");
                }
            }
        }
        return deriv;
    }
    raw() {
        return { filename: this.filename };
    }
    derivativePath(extension) {
        const ext = this.filename.substring(this.filename.lastIndexOf("."));
        const filename = path.basename(this.filename, ext);
        return this.dir + "/" + filename + "." + extension.toLowerCase();
    }
}
exports.default = AbstractAVFile;
//# sourceMappingURL=AbstractAVFile.js.map