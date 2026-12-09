"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const path = require("path");
const DocumentFile_1 = require("./DocumentFile");
class DocumentOrder {
    list = [];
    constructor(list) {
        this.list = list;
    }
    static fromJob(job) {
        let pattern = job.dir + "/*.PDF";
        const options = { nocase: true };
        // Special case for Windows -- we need to account for drive letters:
        const colonIndex = pattern.indexOf(":");
        if (colonIndex > -1) {
            options.root = pattern.substring(0, colonIndex + 2);
            pattern = pattern.substring(colonIndex + 1);
        }
        const list = glob.sync(pattern, options).map(function (pdf) {
            return new DocumentFile_1.DocumentFile(path.basename(pdf), "PDF");
        });
        return new DocumentOrder(list);
    }
    static fromRaw(raw) {
        const list = raw.map(function (list) {
            return DocumentFile_1.DocumentFile.fromRaw(list);
        });
        return new DocumentOrder(list);
    }
    raw() {
        return this.list.map(function (documentfile) {
            return documentfile.raw();
        });
    }
}
exports.default = DocumentOrder;
//# sourceMappingURL=DocumentOrder.js.map