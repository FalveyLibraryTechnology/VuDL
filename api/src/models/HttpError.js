"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = void 0;
class HttpError extends Error {
    name;
    statusCode;
    body;
    constructor(response, ...params) {
        super(...params);
        // Maintains proper stack trace for where our error was thrown (only available on V8)
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, HttpError);
        }
        this.name = "HttpError";
        // Custom debugging information
        this.statusCode = response.statusCode;
        this.body = response?.body;
    }
}
exports.HttpError = HttpError;
//# sourceMappingURL=HttpError.js.map