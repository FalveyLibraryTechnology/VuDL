"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const DocumentFile_1 = require("./DocumentFile");
describe("Document", () => {
    let document;
    beforeEach(() => {
        document = new DocumentFile_1.DocumentFile("test1", "test2");
    });
    it("should return the filename and label", () => {
        const documentRaw = document.raw();
        expect(documentRaw.filename).toEqual("test1");
        expect(documentRaw.label).toEqual("test2");
    });
    it("should return from raw", () => {
        const documentRaw = { filename: "test1", label: "test2" };
        const testPage = DocumentFile_1.DocumentFile.fromRaw(documentRaw);
        expect(testPage.filename).toEqual("test1");
        expect(testPage.label).toEqual("test2");
    });
});
//# sourceMappingURL=DocumentFile.test.js.map