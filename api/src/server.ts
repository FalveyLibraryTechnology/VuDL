/**
 * Module dependencies.
 */

import http from "http";
import passport from "passport";
import session from "express-session";
import debug from "debug";

import app from "./app";
import editRouter from "./routes/edit";
import messengerRouter from "./routes/messenger";
import ingestRouter from "./routes/ingest";
import queueRouter from "./routes/queue";
import indexRouter from "./routes/index";
import { requireLogin, getAuthRouter } from "./routes/auth";
import Authentication from "./services/Authentication";
import Config from "./models/Config";

// Set up session types
declare module "express-session" {
    interface SessionData {
        token?: string;
    }
}

const sess = {
    secret: Config.getInstance().sessionKey,
    saveUninitialized: true,
    resave: true,
};

// Passport dependencies and integration
app.use(session(sess));
Authentication.getInstance().initializePassport();

app.use("/", indexRouter);
app.use("/api/auth", getAuthRouter());
app.use("/api/ingest", ingestRouter);
app.use("/api/edit", editRouter);
app.use("/messenger", messengerRouter);
app.use(
    "/queue",
    passport.initialize(),
    passport.session(),
    requireLogin,
    function (req, res, next) {
        // Arena runs its own Express 4 body-parser (1.x), which only skips an already-parsed
        // body when req._body is set; Express 5's parser no longer sets it, so we set it here
        // to avoid a "stream is not readable" error when Arena re-reads a consumed body:
        if (req.body !== undefined) {
            (req as typeof req & { _body?: boolean })._body = true;
        }
        next();
    },
    queueRouter,
);

/**
 * Get port from environment and store in Express.
 */
const port = normalizePort(process.env.PORT || "9000");
app.set("port", port);

/**
 * Create HTTP server.
 */
const server = http.createServer(app);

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
    const apiDebug = debug("vudlprepjs:server");
    const addr = server.address();
    const bind = typeof addr === "string" ? "pipe " + addr : "port " + addr.port;
    apiDebug("Listening on " + bind);
}

module.exports = server;
