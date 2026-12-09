"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Page = void 0;
class Page {
    filename;
    label;
    constructor(filename, label) {
        this.filename = filename;
        this.label = label;
    }
    static fromRaw(raw) {
        return new Page(raw["filename"], raw["label"]);
    }
    raw() {
        return { filename: this.filename, label: this.label };
    }
}
exports.Page = Page;
exports.default = Page;
//# sourceMappingURL=Page.js.map