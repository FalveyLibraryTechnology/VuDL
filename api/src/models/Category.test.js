"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Category_1 = require("./Category");
// We have an indirect dependency on ImageFile, but we don't really want
// to load it for the context of this test.
jest.mock("./ImageFile", () => {
    return {};
});
describe("Category", () => {
    let category;
    beforeEach(() => {
        category = new Category_1.Category("test1");
    });
    it("should return the directory name", () => {
        expect(category.dir).toEqual("test1");
    });
    it("should return the category and jobs in raw format", () => {
        const categoryRaw = category.raw();
        expect(categoryRaw.category).toEqual("test1");
        expect(categoryRaw.jobs).toEqual([]);
    });
});
//# sourceMappingURL=Category.test.js.map