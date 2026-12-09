"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const http_status_codes_1 = require("http-status-codes");
const app_1 = __importDefault(require("../app"));
const index_1 = __importDefault(require("./index"));
const Config_1 = __importDefault(require("../models/Config"));
jest.mock("../models/Config");
describe("index", () => {
    let config;
    beforeAll(() => {
        app_1.default.use("/", index_1.default);
        config = {
            allowedOrigins: ["http://localhost:3000", "http://localhost:9000"],
        };
        jest.spyOn(Config_1.default, "getInstance").mockReturnValue(config);
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("can get the favicon index ", async () => {
        const consoleLogSpy = jest.spyOn(console, "log").mockImplementation(jest.fn());
        await (0, supertest_1.default)(app_1.default).get("/favicon.ico").expect(http_status_codes_1.StatusCodes.NOT_FOUND);
        expect(consoleLogSpy).toHaveBeenCalledTimes(1);
        // Second parameter is timestamp; we don't really care what it is:
        expect(consoleLogSpy).toHaveBeenCalledWith("Time: ", expect.anything());
    });
});
//# sourceMappingURL=index.test.js.map