"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto = require("crypto");
const passport = require("passport");
const saml = require("@node-saml/passport-saml");
const LocalStrategy = require("passport-local");
const Config_1 = __importDefault(require("../models/Config"));
const Database_1 = require("./Database");
class Authentication {
    static instance;
    config;
    constructor(config) {
        this.config = config;
    }
    static getInstance() {
        if (!Authentication.instance) {
            Authentication.instance = new Authentication(Config_1.default.getInstance());
        }
        return Authentication.instance;
    }
    isLegalUsername(username) {
        const legalUsers = this.config.authenticationLegalUsernames;
        // If there is no legal user list, then all users are legal:
        if (legalUsers.length === 0) {
            return true;
        }
        return legalUsers.includes(username);
    }
    getLocalStrategy() {
        const db = Database_1.Database.getInstance();
        const passwordRequired = this.config.authenticationRequirePasswords;
        return new LocalStrategy(async function (username, password, done) {
            if (!this.isLegalUsername(username)) {
                return done(null, false);
            }
            if (passwordRequired) {
                const user = await db.getUserBy("username", username);
                if (user?.hash === Authentication.getInstance().hashPassword(password)) {
                    return done(null, user);
                }
            }
            else {
                const user = await db.getOrCreateUser(username);
                return done(null, user);
            }
            return done(null, false);
        }.bind(this));
    }
    getSamlStrategy() {
        return new saml.Strategy({
            callbackUrl: `${this.config.backendUrl}/api/auth/login`,
            entryPoint: this.config.samlEntryPoint,
            issuer: this.config.backendUrl,
            idpCert: this.config.samlCertificate,
            wantAssertionsSigned: false,
            wantAuthnResponseSigned: false,
            passReqToCallback: false,
        }, async (profile, done) => {
            let user = null;
            if (this.isLegalUsername(profile?.nameID)) {
                const db = Database_1.Database.getInstance();
                user = await db.getOrCreateUser(profile.nameID);
            }
            done(null, user ? user : undefined);
        }, (profile, done) => {
            // TODO: implement a logout function here:
            done(null);
        });
    }
    hashPassword(password) {
        const hash = crypto.createHash(this.config.authenticationHashAlgorithm);
        hash.update(password + this.config.authenticationSalt);
        return hash.digest("hex");
    }
    initializePassport() {
        passport.serializeUser(function (user, done) {
            done(null, user.id);
        });
        passport.deserializeUser(async function (id, done) {
            const user = await Database_1.Database.getInstance().getUserBy("id", id);
            done(null, user);
        });
        const authStrategy = Config_1.default.getInstance().authenticationStrategy;
        if (authStrategy === "local") {
            passport.use(this.getLocalStrategy());
        }
        else if (authStrategy === "saml") {
            const samlStrategy = this.getSamlStrategy();
            passport.use(samlStrategy);
        }
        else {
            throw new Error(`Unsupported auth strategy: ${authStrategy}`);
        }
    }
}
exports.default = Authentication;
//# sourceMappingURL=Authentication.js.map