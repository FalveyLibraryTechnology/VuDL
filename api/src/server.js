"use strict";
/**
 * Module dependencies.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const passport_1 = __importDefault(require("passport"));
const express_session_1 = __importDefault(require("express-session"));
const debug_1 = __importDefault(require("debug"));
const app_1 = __importDefault(require("./app"));
const edit_1 = __importDefault(require("./routes/edit"));
const messenger_1 = __importDefault(require("./routes/messenger"));
const ingest_1 = __importDefault(require("./routes/ingest"));
const queue_1 = __importDefault(require("./routes/queue"));
const index_1 = __importDefault(require("./routes/index"));
const auth_1 = require("./routes/auth");
const Authentication_1 = __importDefault(require("./services/Authentication"));
const Config_1 = __importDefault(require("./models/Config"));
const sess = {
    secret: Config_1.default.getInstance().sessionKey,
    saveUninitialized: true,
    resave: true,
};
// Passport dependencies and integration
app_1.default.use((0, express_session_1.default)(sess));
Authentication_1.default.getInstance().initializePassport();
app_1.default.use("/", index_1.default);
app_1.default.use("/api/auth", (0, auth_1.getAuthRouter)());
app_1.default.use("/api/ingest", ingest_1.default);
app_1.default.use("/api/edit", edit_1.default);
app_1.default.use("/messenger", messenger_1.default);
app_1.default.use("/queue", passport_1.default.initialize(), passport_1.default.session(), auth_1.requireLogin, function (req, res, next) {
    // Arena runs its own Express 4 body-parser (1.x), which only skips an already-parsed
    // body when req._body is set; Express 5's parser no longer sets it, so we set it here
    // to avoid a "stream is not readable" error when Arena re-reads a consumed body:
    if (req.body !== undefined) {
        req._body = true;
    }
    next();
}, queue_1.default);
/**
 * Get port from environment and store in Express.
 */
const port = normalizePort(process.env.PORT || "9000");
app_1.default.set("port", port);
/**
 * Create HTTP server.
 */
const server = http_1.default.createServer(app_1.default);
/**
 * Listen on provided port, on all network interfaces.
 */
server.listen(port, () => console.log("Express started on port " + port));
server.on("error", onError);
server.on("listening", onListening);
/**
 * Normalize a port into a number, string, or false.
 */
function normalizePort(val) {
    const port = parseInt(val, 10);
    if (isNaN(port)) {
        // named pipe
        return val;
    }
    if (port >= 0) {
        // port number
        return port;
    }
    return false;
}
/**
 * Event listener for HTTP server "error" event.
 */
function onError(error) {
    if (error.syscall !== "listen") {
        throw error;
    }
    const bind = typeof port === "string" ? "Pipe " + port : "Port " + port;
    // handle specific listen errors with friendly messages
    switch (error.code) {
        case "EACCES":
            console.error(bind + " requires elevated privileges");
            process.exit(1);
            break;
        case "EADDRINUSE":
            console.error(bind + " is already in use");
            process.exit(1);
            break;
        default:
            throw error;
    }
}
/**
 * Event listener for HTTP server "listening" event.
 */
function onListening() {
    const apiDebug = (0, debug_1.default)("vudlprepjs:server");
    const addr = server.address();
    const bind = typeof addr === "string" ? "pipe " + addr : "port " + addr.port;
    apiDebug("Listening on " + bind);
}
module.exports = server;
//# sourceMappingURL=server.js.map