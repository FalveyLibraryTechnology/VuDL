"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentFile = void 0;
class DocumentFile {
    filename;
    label;
    constructor(filename, label) {
        this.filename = filename;
        this.label = label;
    }
    static fromRaw(raw) {
        return new DocumentFile(raw.filename, raw.label);
    }
    raw() {
        return { filename: this.filename, label: this.label };
    }
}
exports.DocumentFile = DocumentFile;
exports.default = DocumentFile;
//# sourceMappingURL=DocumentFile.js.map