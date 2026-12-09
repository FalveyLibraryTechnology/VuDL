"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Database = void 0;
const fs = require("fs");
const path = require("path");
const Config_1 = __importDefault(require("../models/Config"));
const knex_1 = require("knex");
const nanoid_1 = require("nanoid");
const Authentication_1 = __importDefault(require("./Authentication"));
class Database {
    static instance;
    config;
    auth;
    connection = null;
    tokenLifetime = 24 * 60 * 60 * 1000;
    constructor(config, auth) {
        this.config = config;
        this.auth = auth;
    }
    static getInstance() {
        if (!Database.instance) {
            Database.instance = new Database(Config_1.default.getInstance(), Authentication_1.default.getInstance());
        }
        return Database.instance;
    }
    async connect() {
        console.log("Database:connect");
        const config = {
            client: this.config.databaseClient,
            connection: this.config.databaseConnectionSettings,
            useNullAsDefault: true,
        };
        this.connection = await (0, knex_1.knex)(config);
        await this.initialize(this.connection);
        console.log("Database:ready");
    }
    async initialize(db) {
        // Special case: if we're using a disk-based database, make sure the containing directory exists:
        if (this.config.databaseClient === "sqlite3") {
            const dbFilename = this.config.databaseConnectionSettings.filename;
            const dataDir = path.dirname(dbFilename);
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir);
            }
        }
        // If the database has already been initialized, we are done!
        try {
            // Try to select from the user table; if this throws an exception, we probably need to initialize.
            await this.getUserBy("id", -1);
            // If we got this far, the database is already initialized.
            return;
        }
        catch (e) {
            // Not the expected error message -- rethrow!
            if (!e.message.match(/no such table|Table .* doesn't exist/)) {
                throw e;
            }
            console.log("Database:createTables");
        }
        await db.schema.dropTableIfExists("users");
        await db.schema.createTable("users", (table) => {
            table.increments("id");
            table.string("username");
            table.string("hash");
        });
        await db.schema.dropTableIfExists("tokens");
        await db.schema.createTable("tokens", (table) => {
            table.string("token").primary();
            table.timestamp("created_at").notNullable();
            table.integer("user_id").unsigned().references("users.id");
        });
        await db.schema.dropTableIfExists("pids");
        await db.schema.createTable("pids", (table) => {
            table.string("namespace").primary();
            table.integer("pid");
        });
        const initialPid = {
            namespace: this.config.fedoraPidNameSpace,
            pid: this.config.initialPidValue,
        };
        await db("pids").insert(initialPid);
        const users = this.config.databaseInitialUsers;
        for (const username in users) {
            const pass = users[username];
            const hash = this.auth.hashPassword(pass);
            console.log(`Database:insert: ${username}`);
            await db("users").insert({ username, hash });
        }
    }
    async getConnection() {
        if (this.connection === null) {
            await this.connect();
        }
        return this.connection;
    }
    async getOrCreateUser(username) {
        let user = await this.getUserBy("username", username);
        if (user === null) {
            const db = await this.getConnection();
            await db("users").insert({ username });
            user = await this.getUserBy("username", username);
        }
        return user;
    }
    async getUserBy(key, val) {
        const db = await this.getConnection();
        const users = await db("users").where(key, val);
        return users[0] ?? null;
    }
    async confirmToken(token) {
        const db = await this.getConnection();
        const rows = await db("tokens")
            .select("*", db.raw("? as ??", [db.fn.now(), "now"]))
            .where("token", token);
        const check = (rows ?? [null])[0];
        // Failed check -- something is wrong!
        if (!check) {
            return false;
        }
        // If token has expired, clear it out:
        const timePassedInSeconds = (new Date(check.now).getTime() - new Date(check.created_at).getTime()) / 1000;
        if (timePassedInSeconds > this.tokenLifetime) {
            await db("tokens").where("token", token).delete();
            return false;
        }
        return true;
    }
    async getNextPid(namespace) {
        const db = await this.getConnection();
        let pid = "";
        // We don't want to create a duplicate PID or get out of sync, so we need to
        // do this as a transcation!
        await db.transaction(async function (trx) {
            // Get the latest PID, and fail if we can't find it:
            const current = await trx("pids").where("namespace", namespace);
            if (current.length < 1) {
                throw new Error("Cannot find PID for namespace: " + namespace);
            }
            // Increment the PID and update the database:
            const numericPortion = current[0].pid + 1;
            await trx("pids").where("namespace", namespace).update("pid", numericPortion);
            // Commit the transaction:
            await trx.commit();
            // Only update the variable AFTER everything has been successful:
            pid = namespace + ":" + numericPortion;
        });
        if (pid.length === 0) {
            throw new Error("Unexpected pid generation error.");
        }
        return pid;
    }
    async makeToken(user) {
        if (user === null) {
            return null;
        }
        const db = await this.getConnection();
        const token = (0, nanoid_1.nanoid)();
        await db("tokens").insert({
            token,
            user_id: user.id,
            created_at: db.fn.now(),
        });
        return token;
    }
}
exports.Database = Database;
exports.default = Database;
//# sourceMappingURL=Database.js.map