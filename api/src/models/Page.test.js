"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Page_1 = require("./Page");
describe("Page", () => {
    let page;
    beforeEach(() => {
        page = new Page_1.Page("test1", "test2");
    });
    it("should return the filename and label", () => {
        const pageRaw = page.raw();
        expect(pageRaw.filename).toEqual("test1");
        expect(pageRaw.label).toEqual("test2");
    });
    it("should return from raw", () => {
        const pageRaw = { filename: "test1", label: "test2" };
        const testPage = Page_1.Page.fromRaw(pageRaw);
        expect(testPage.filename).toEqual("test1");
        expect(testPage.label).toEqual("test2");
    });
});
//# sourceMappingURL=Page.test.js.map