import { Router } from "express";
import { compare, hash } from "bcryptjs";
import { HttpError } from "../errors.js";
import User from "../models/User.js";
import { endSession, readSessionUser, startSession } from "../services/session.js";

const hashRounds = 12;
// Used when an email is missing so the sign-in route still runs the password check.
const emptyAccountHash = hash("no sign-in account", hashRounds);

function readName(value) {
    const name = typeof value === "string" ? value.trim() : "";
    if (name.length < 2 || name.length > 60) {
        throw new HttpError(400, "Enter a name between 2 and 60 characters.");
    }
    return name;
}

function readEmail(value) {
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new HttpError(400, "Enter a valid email address.");
    }
    return email;
}

function isPasswordValid(value) {
    return typeof value === "string" && value.length >= 8 && Buffer.byteLength(value, "utf8") <= 72;
}

function readNewPassword(value) {
    if (!isPasswordValid(value)) {
        throw new HttpError(400, "Enter at least 8 characters and at most 72 UTF-8 bytes for the password.");
    }
    return value;
}

function publicUser(user) {
    return { id: user._id.toString(), name: user.name, email: user.email };
}

export function authRoutes(production) {
    const router = Router();

    router.get("/me", async (req, res) => {
        const user = await readSessionUser(req);
        res.json({ user: user ? publicUser(user) : null });
    });

    router.post("/register", async (req, res) => {
        const name = readName(req.body?.name);
        const email = readEmail(req.body?.email);
        const password = readNewPassword(req.body?.password);
        const passwordHash = await hash(password, hashRounds);
        const user = await User.create({ name, email, passwordHash });
        await startSession(req, user);
        res.status(201).json({ user: publicUser(user) });
    });

    router.post("/login", async (req, res) => {
        const email = readEmail(req.body?.email);
        const password = req.body?.password;
        if (!isPasswordValid(password)) {
            throw new HttpError(401, "Email or password is incorrect.");
        }

        const user = await User.findOne({ email }).select("+passwordHash +sessionVersion");
        const match = await compare(password, user?.passwordHash || await emptyAccountHash);
        if (!user || !match) {
            throw new HttpError(401, "Email or password is incorrect.");
        }
        await startSession(req, user);
        res.json({ user: publicUser(user) });
    });

    router.post("/logout", async (req, res) => {
        await endSession(req, res, production);
        res.sendStatus(204);
    });

    router.patch("/me", async (req, res) => {
        // This route also needs the hash to check the current password.
        const account = await readSessionUser(req, "+passwordHash +sessionVersion");
        if (!account) {
            throw new HttpError(401, "Sign in again to update your account.");
        }
        const body = req.body ?? {};
        const name = body.name === undefined ? account.name : readName(body.name);
        const email = body.email === undefined ? account.email : readEmail(body.email);
        const hasNewPassword = body.newPassword !== undefined && body.newPassword !== "";
        const credentialsChanged = email !== account.email || hasNewPassword;
        const updates = { $set: { name } };

        if (credentialsChanged) {
            const password = body.currentPassword;
            if (!isPasswordValid(password) || !await compare(password, account.passwordHash)) {
                throw new HttpError(403, "Enter your current password to update your email or password.");
            }
            updates.$set.email = email;
            if (hasNewPassword) {
                updates.$set.passwordHash = await hash(readNewPassword(body.newPassword), hashRounds);
            }
            updates.$inc = { sessionVersion: 1 };
        }

        const user = await User.findOneAndUpdate(
            { _id: account._id, sessionVersion: account.sessionVersion },
            updates,
            { returnDocument: "after" }
        ).select("+sessionVersion");
        if (!user) {
            throw new HttpError(401, "Sign in again to update your account.");
        }
        if (credentialsChanged) {
            await startSession(req, user);
        }
        res.json({ user: publicUser(user) });
    });

    return router;
}
