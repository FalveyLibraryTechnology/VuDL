"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const glob = require("glob");
const path = require("path");
const Page_1 = require("./Page");
class PageOrder {
    pages = [];
    constructor(pages) {
        this.pages = pages;
    }
    static fromJob(job) {
        let pattern = job.dir + "/*.TI{F,FF}";
        const options = { nocase: true };
        // Special case for Windows -- we need to account for drive letters:
        const colonIndex = pattern.indexOf(":");
        if (colonIndex > -1) {
            options.root = pattern.substring(0, colonIndex + 2);
            pattern = pattern.substring(colonIndex + 1);
        }
        const files = glob.sync(pattern, options);
        // Sort ignoring extensions, otherwise "a_back.tif" sorts before "a.tif"
        // due to comparison between "." and "_".
        files.sort((a, b) => {
            const aParts = a.split(".");
            const bParts = b.split(".");
            const firstPartResults = aParts[0].localeCompare(bParts[0]);
            return firstPartResults === 0 ? a.localeCompare(b) : firstPartResults;
        });
        const pages = files.map((file) => {
            return new Page_1.Page(path.basename(file), "");
        });
        return new PageOrder(pages);
    }
    static fromRaw(raw) {
        const pages = raw.map(function (page) {
            return Page_1.Page.fromRaw(page);
        });
        return new PageOrder(pages);
    }
    get raw() {
        return this.pages.map(function (page) {
            return page.raw();
        });
    }
}
exports.default = PageOrder;
//# sourceMappingURL=PageOrder.js.map