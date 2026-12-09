"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const Solr_1 = __importDefault(require("./Solr"));
const SolrCache_1 = __importDefault(require("./SolrCache"));
const fs_1 = __importDefault(require("fs"));
describe("Solr", () => {
    let solr;
    beforeEach(() => {
        solr = Solr_1.default.getInstance();
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("deletes records", async () => {
        const updateSpy = jest.spyOn(solr, "updateSolr").mockImplementation(jest.fn());
        const cacheSpy = jest.spyOn(SolrCache_1.default.getInstance(), "purgeFromCacheIfEnabled").mockImplementation(jest.fn());
        solr.deleteRecord("foo", "bar");
        expect(updateSpy).toHaveBeenCalledWith("foo", '{"delete":{"query":"id:\\"bar\\""}}');
        expect(cacheSpy).toHaveBeenCalledWith("bar");
    });
    it("indexes records", async () => {
        const updateSpy = jest.spyOn(solr, "updateSolr").mockImplementation(jest.fn());
        const cacheSpy = jest.spyOn(SolrCache_1.default.getInstance(), "writeToCacheIfEnabled").mockImplementation(jest.fn());
        solr.indexRecord("foo", { id: "bar", foo: "baz" });
        const expectedDoc = '{"add":{"doc":{"id":"bar","foo":"baz"}}}';
        expect(updateSpy).toHaveBeenCalledWith("foo", expectedDoc);
        expect(cacheSpy).toHaveBeenCalledWith("bar", expectedDoc);
    });
    it("reindexes from file", async () => {
        const fileContents = "blah blah";
        const fileSpy = jest.spyOn(fs_1.default, "readFileSync").mockReturnValue(fileContents);
        const updateSpy = jest.spyOn(solr, "updateSolr").mockImplementation(jest.fn());
        solr.reindexFromFile("foo", "/blah.txt");
        expect(fileSpy).toHaveBeenCalledWith("/blah.txt");
        expect(updateSpy).toHaveBeenCalledWith("foo", fileContents);
    });
});
//# sourceMappingURL=Solr.test.js.map