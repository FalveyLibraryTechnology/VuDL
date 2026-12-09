"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.datastreamSanitizer = exports.pidSanitizer = exports.pidSanitizeRegEx = exports.defaultSanitizeRegEx = void 0;
exports.sanitizeParameters = sanitizeParameters;
exports.defaultSanitizeRegEx = /^[-.a-zA-Z0-9_]+$/;
exports.pidSanitizeRegEx = /^[a-zA-Z]+:[0-9]+$/;
function sanitizeParameters(customRules = {}, defaultRule = exports.defaultSanitizeRegEx) {
    return function (req, res, next) {
        for (const key in req.params) {
            const val = req.params[key];
            // make sure it's a string before matching
            if (typeof val !== "string" || !val.match(customRules[key] ?? defaultRule)) {
                return res.status(400).json({ error: "invalid: " + key });
            }
        }
        next();
    };
}
exports.pidSanitizer = sanitizeParameters({ pid: exports.pidSanitizeRegEx }, /^$/);
exports.datastreamSanitizer = sanitizeParameters({ pid: exports.pidSanitizeRegEx, stream: exports.defaultSanitizeRegEx }, /^$/);
//# sourceMappingURL=sanitize.js.map