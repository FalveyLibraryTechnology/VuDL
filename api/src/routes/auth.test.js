"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const express_session_1 = __importDefault(require("express-session"));
const http_status_codes_1 = require("http-status-codes");
const app_1 = __importDefault(require("../app"));
const auth_1 = require("./auth");
const Config_1 = __importDefault(require("../models/Config"));
describe("index", () => {
    beforeAll(() => {
        Config_1.default.setInstance(new Config_1.default({}));
        app_1.default.use((0, express_session_1.default)({ secret: "testing", resave: true, saveUninitialized: true }));
        app_1.default.use("/auth", (0, auth_1.getAuthRouter)());
    });
    beforeEach(() => {
        Config_1.default.setInstance(new Config_1.default({}));
    });
    afterEach(() => {
        jest.restoreAllMocks();
    });
    it("displays a login form by default", async () => {
        const response = await (0, supertest_1.default)(app_1.default).get("/auth/login").expect(http_status_codes_1.StatusCodes.OK);
        expect(response.text).not.toContain("Login failed; please try again.");
        expect(response.text).toContain(`<form action="/api/auth/login" method="post">`);
        expect(response.text).toContain("Username");
        expect(response.text).toContain("Password");
        expect(response.text).toContain("Submit");
    });
    it("displays a fail message when appropriate", async () => {
        const response = await (0, supertest_1.default)(app_1.default).get("/auth/login?fail=true").expect(http_status_codes_1.StatusCodes.OK);
        expect(response.text).toContain("Login failed; please try again.");
        expect(response.text).toContain(`<form action="/api/auth/login" method="post">`);
        expect(response.text).toContain("Username");
        expect(response.text).toContain("Password");
        expect(response.text).toContain("Submit");
    });
    it("can disable the password control", async () => {
        Config_1.default.setInstance(new Config_1.default({
            Authentication: {
                require_passwords: "false",
            },
        }));
        const response = await (0, supertest_1.default)(app_1.default).get("/auth/login").expect(http_status_codes_1.StatusCodes.OK);
        expect(response.text).not.toContain("Login failed; please try again.");
        expect(response.text).toContain(`<form action="/api/auth/login" method="post">`);
        expect(response.text).toContain("Username");
        expect(response.text).not.toContain("Password");
        expect(response.text).toContain("Submit");
    });
});
//# sourceMappingURL=auth.test.js.map