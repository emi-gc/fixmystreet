import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import { HttpError } from "../errors.js";
import User from "../models/User.js";

const sessionLength = 7 * 24 * 60 * 60 * 1000;
const cookieName = "fixmystreet.sid";

function cookieSettings(production) {
    return { httpOnly: true, sameSite: "lax", secure: production, path: "/" };
}

export function sessionMiddleware(secret, production) {
    return session({
        name: cookieName,
        secret,
        resave: false,
        saveUninitialized: false,
        cookie: { ...cookieSettings(production), maxAge: sessionLength },
        store: MongoStore.create({
            client: mongoose.connection.getClient(),
            dbName: mongoose.connection.name,
            collectionName: "street_sessions"
        })
    });
}

export async function startSession(req, user) {
    // Change the session ID during sign-in and wait for MongoDB to save it.
    await new Promise((resolve, reject) => {
        req.session.regenerate((error) => {
            if (error) {
                reject(error);
            } else {
                resolve();
            }
        });
    });
    req.session.userId = user._id.toString();
    req.session.userVersion = user.sessionVersion;
    await new Promise((resolve, reject) => {
        req.session.save((error) => {
            if (error) {
                reject(error);
            } else {
                resolve();
            }
        });
    });
}

export async function endSession(req, res, production) {
    await new Promise((resolve, reject) => {
        req.session.destroy((error) => {
            if (error) {
                reject(error);
            } else {
                resolve();
            }
        });
    });
    res.clearCookie(cookieName, cookieSettings(production));
}

export async function readSessionUser(req, fields = "") {
    if (!req.session.userId) {
        return null;
    }
    // Changing a password or email revokes all sessions with the old version.
    return User.findOne({
        _id: req.session.userId,
        sessionVersion: req.session.userVersion
    }).select(fields);
}

export async function requireUser(req, res, next) {
    req.user = await readSessionUser(req);
    if (!req.user) {
        throw new HttpError(401, "Sign in to continue.");
    }
    next();
}
