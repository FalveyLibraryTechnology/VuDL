"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const http_status_codes_1 = require("http-status-codes");
const app_1 = __importDefault(require("../app"));
const messenger_1 = __importDefault(require("./messenger"));
const Config_1 = __importDefault(require("../models/Config"));
const Database_1 = __importDefault(require("../services/Database"));
const QueueManager_1 = __importDefault(require("../services/QueueManager"));
const SolrIndexer_1 = __importDefault(require("../services/SolrIndexer"));
jest.mock("../services/QueueManager");
jest.mock("../services/SolrIndexer");
describe("messenger", () => {
    let config;
    beforeAll(() => {
        app_1.default.use("/messenger", messenger_1.default);
        config = {
            allowed_origins: ["http://localhost:3000", "http://localhost:9000"],
        };
        Config_1.default.setInstance(new Config_1.default(config));
        jest.spyOn(Database_1.default.getInstance(), "confirmToken").mockResolvedValue(true);
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe("post /pdfgenerator/:pid", () => {
        let queueManager;
        it("will forward requests to the queue manager", async () => {
            const generatePdf = jest.fn();
            queueManager = { generatePdf };
            jest.spyOn(QueueManager_1.default, "getInstance").mockReturnValue(queueManager);
            await (0, supertest_1.default)(app_1.default)
                .post("/messenger/pdfgenerator/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.OK);
            expect(generatePdf).toHaveBeenCalledWith("foo:123");
        });
    });
    describe("get /solrindex/:pid", () => {
        let solrIndexer;
        beforeEach(() => {
            solrIndexer = {
                getFields: jest.fn(),
            };
            jest.spyOn(SolrIndexer_1.default, "getInstance").mockReturnValue(solrIndexer);
        });
        it("will display indexing results", async () => {
            solrIndexer.getFields.mockResolvedValue({ foo: "bar" });
            const response = await (0, supertest_1.default)(app_1.default)
                .get("/messenger/solrindex/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.OK);
            expect(response.text).toEqual('{\n\t"foo": "bar"\n}');
            expect(solrIndexer.getFields).toHaveBeenCalledWith("foo:123");
        });
        it("will handle exceptions gracefully", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            solrIndexer.getFields.mockImplementation(() => {
                throw new Error("kaboom");
            });
            const response = await (0, supertest_1.default)(app_1.default)
                .get("/messenger/solrindex/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR);
            expect(response.text).toEqual("kaboom");
            expect(consoleSpy).toHaveBeenCalled();
        });
    });
    describe("post /solrindex/:pid", () => {
        let solrIndexer;
        beforeEach(() => {
            solrIndexer = {
                indexPid: jest.fn(),
            };
            jest.spyOn(SolrIndexer_1.default, "getInstance").mockReturnValue(solrIndexer);
        });
        it("will display indexing results", async () => {
            solrIndexer.indexPid.mockResolvedValue({ statusCode: 200 });
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/solrindex/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.OK);
            expect(response.text).toEqual("ok");
            expect(solrIndexer.indexPid).toHaveBeenCalledWith("foo:123");
        });
        it("will proxy error statuses", async () => {
            solrIndexer.indexPid.mockResolvedValue({ statusCode: 400, body: { error: { msg: "kaboom" } } });
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/solrindex/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            expect(response.text).toEqual("kaboom");
            expect(solrIndexer.indexPid).toHaveBeenCalledWith("foo:123");
        });
        it("will handle exceptions gracefully", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            solrIndexer.indexPid.mockImplementation(() => {
                throw new Error("kaboom");
            });
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/solrindex/foo:123")
                .set("Authorization", "Bearer test")
                .send()
                .expect(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR);
            expect(response.text).toEqual("kaboom");
            expect(consoleSpy).toHaveBeenCalled();
        });
    });
    describe("post /queuesolrindex", () => {
        let body;
        let queueManager;
        beforeEach(() => {
            body = {
                prefix: "foo:",
                from: "3",
                to: "5",
            };
            queueManager = {
                performIndexOperation: jest.fn(),
            };
            jest.spyOn(QueueManager_1.default, "getInstance").mockReturnValue(queueManager);
        });
        it("will handle missing parameters appropriately", async () => {
            body = {};
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/queuesolrindex")
                .set("Authorization", "Bearer test")
                .set("Content-Type", "application/json")
                .send(JSON.stringify(body))
                .expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            expect(response.text).toEqual("Parameter(s) missing; expected prefix, from and to");
        });
        it("will handle out of order range parameters appropriately", async () => {
            body.from = "7";
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/queuesolrindex")
                .set("Authorization", "Bearer test")
                .set("Content-Type", "application/json")
                .send(JSON.stringify(body))
                .expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            expect(response.text).toEqual("from value must be lower than to value");
        });
        it("will process valid parameters correctly", async () => {
            await (0, supertest_1.default)(app_1.default)
                .post("/messenger/queuesolrindex")
                .set("Authorization", "Bearer test")
                .set("Content-Type", "application/json")
                .send(JSON.stringify(body))
                .expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledTimes(3);
            expect(queueManager.performIndexOperation).toHaveBeenNthCalledWith(1, "foo:3", "index");
            expect(queueManager.performIndexOperation).toHaveBeenNthCalledWith(2, "foo:4", "index");
            expect(queueManager.performIndexOperation).toHaveBeenNthCalledWith(3, "foo:5", "index");
        });
        it("will handle queue exceptions gracefully", async () => {
            queueManager.performIndexOperation.mockImplementation(() => {
                throw new Error("kaboom");
            });
            const response = await (0, supertest_1.default)(app_1.default)
                .post("/messenger/queuesolrindex")
                .set("Authorization", "Bearer test")
                .set("Content-Type", "application/json")
                .send(JSON.stringify(body))
                .expect(http_status_codes_1.StatusCodes.INTERNAL_SERVER_ERROR);
            expect(response.text).toEqual("Index operation failed, iteration 3, error: kaboom");
        });
    });
    describe("post /camel", () => {
        let body;
        let pid;
        let queueManager;
        beforeEach(() => {
            pid = "vudl:123";
            body = {
                id: `www.test.com/${pid}/MASTER`,
                type: "#Create",
            };
            queueManager = {
                performIndexOperation: jest.fn(),
                queueMetadataOperation: jest.fn(),
            };
            jest.spyOn(QueueManager_1.default, "getInstance").mockReturnValue(queueManager);
        });
        it("will handle missing IDs appropriately", async () => {
            body = {};
            const response = await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            expect(response.text).toEqual("Missing id in body");
        });
        it("will handle missing types appropriately", async () => {
            delete body.type;
            const response = await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            expect(response.text).toEqual("Missing type in body");
        });
        it("will handle missing PIDs appropriately", async () => {
            body.id = `www.test.com/`;
            const response = await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(response.text).toEqual("ok - nothing to process");
        });
        it("handles unknown messages appropriately", async () => {
            body.type = "#Weird";
            const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(jest.fn());
            const response = await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.BAD_REQUEST);
            const expectedMessage = "Unexpected action: Weird (on PID: vudl:123)";
            expect(consoleErrorSpy).toHaveBeenCalledWith(expectedMessage);
            expect(response.text).toEqual(expectedMessage);
        });
        it("will only queue an index operation for base PID", async () => {
            body.id = `www.test.com/${pid}`;
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "index");
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
        });
        it("will only queue an index operation for non-MASTER datastreams", async () => {
            body.id = `www.test.com/${pid}/THUMBNAIL`;
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "index");
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
        });
        it("will queue index AND metadata operation for MASTER datastreams", async () => {
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "index");
            expect(queueManager.queueMetadataOperation).toHaveBeenCalledWith(pid, "add");
        });
        it("will handle deletion of the base PID", async () => {
            body.id = `www.test.com/${pid}`;
            body.type = "#Delete";
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "delete");
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
        });
        it("will ignore Follow actions", async () => {
            body.id = `www.test.com/${pid}`;
            body.type = "#Follow";
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).not.toHaveBeenCalled();
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
        });
        it("will handle purging of the base PID (same as Deletion)", async () => {
            body.id = `www.test.com/${pid}`;
            body.type = "#Purge";
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "delete");
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
        });
        it("will treat datastream deletion as an update", async () => {
            body.id = `www.test.com/${pid}/THUMBNAIL`;
            body.type = "#Delete";
            const consoleLogSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
            await (0, supertest_1.default)(app_1.default).post("/messenger/camel").send(body).expect(http_status_codes_1.StatusCodes.OK);
            expect(queueManager.performIndexOperation).toHaveBeenCalledWith(pid, "index");
            expect(queueManager.queueMetadataOperation).not.toHaveBeenCalled();
            expect(consoleLogSpy).toHaveBeenCalledWith("vudl:123 datastream THUMBNAIL deleted; updating...");
        });
    });
});
//# sourceMappingURL=messenger.test.js.map