"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.requireLogin = requireLogin;
exports.requireToken = requireToken;
exports.getAuthRouter = getAuthRouter;
const express_1 = require("express"); // Types
const passport = require("passport");
const Config_1 = __importDefault(require("../models/Config"));
const Database_1 = require("../services/Database");
const loginPath = "/api/auth/login";
function authenticate(req, res, next) {
    const authMethod = passport.authenticate(Config_1.default.getInstance().authenticationStrategy, {
        failureRedirect: loginPath + "?fail=true",
        // We need to remember the referer when we regenerate the session so that post-login redirect works:
        keepSessionInfo: true,
    });
    authMethod(req, res, next);
}
function saveSessionReferer(req) {
    req.session.referer = req.originalUrl;
}
function requireLogin(req, res, next) {
    if (req.user) {
        return next();
    }
    saveSessionReferer(req);
    res.redirect(loginPath);
}
async function requireToken(req, res, next) {
    // Check for API key in header or session
    const userToken = req.header("Authorization") ? req.header("Authorization").slice(6) : (req.session.token ?? null);
    if (await Database_1.Database.getInstance().confirmToken(userToken)) {
        return next();
    }
    // Take ye to login!
    saveSessionReferer(req);
    res.sendStatus(401);
}
// Express session settings
function getAuthRouter() {
    const authRouter = (0, express_1.Router)();
    authRouter.use(passport.initialize());
    authRouter.use(passport.session());
    // Debug sessions
    authRouter.use(function (req, res, next) {
        if (req.method === "OPTIONS") {
            return next();
        }
        for (const key in req.session) {
            if (key == "cookie") {
                continue;
            }
        }
        next();
    });
    function saveReferer(req, res, next) {
        if (req.query.referer ?? false) {
            req.session.referer = req.query.referer;
        }
        next();
    }
    function showLoginForm(req, res) {
        const requirePasswords = Config_1.default.getInstance().authenticationRequirePasswords;
        const failed = (req.query.fail ?? "").length > 0;
        res.render("../../views/login", { requirePasswords, failed });
    }
    function postLoginRedirect(req, res) {
        const referral = req.query.referer ?? req.session.referer;
        res.redirect(referral ?? Config_1.default.getInstance().clientUrl);
        req.session.referer = null;
    }
    // We have a different login flow depending on whether or not there's a login screen...
    const loginFlow = Config_1.default.getInstance().authenticationStrategy === "saml"
        ? [saveReferer, authenticate, postLoginRedirect]
        : [saveReferer, showLoginForm];
    authRouter.get("/login", ...loginFlow);
    // Use passport.authenticate() as route middleware to authenticate the
    // request.  If authentication fails, the user will be redirected back to the
    // login page.  Otherwise, the primary route function will be called,
    // which, in this example, will redirect the user to the referring URL.
    authRouter.post("/login", authenticate, postLoginRedirect);
    authRouter.get("/logout", passport.initialize(), async function (req, res) {
        await req.logout(() => {
            res.redirect(Config_1.default.getInstance().clientUrl);
        });
    });
    authRouter.get("/token/confirm/:token", async function (req, res) {
        const isGood = await Database_1.Database.getInstance().confirmToken(req.params.token);
        res.sendStatus(isGood ? 200 : 401);
    });
    authRouter.get("/token/mint", async function (req, res) {
        if (!req.user) {
            return res.sendStatus(401);
        }
        const token = await Database_1.Database.getInstance().makeToken(req.user);
        req.session.token = token;
        res.json(token);
    });
    return authRouter;
}
//# sourceMappingURL=auth.js.map