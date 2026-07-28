"use strict";

/**
 * Export a Cursor agent transcript (.jsonl) to a portable Markdown backup.
 *
 * Usage:
 *   node scripts/export-agent-chat.js <src.jsonl> <dest.md>
 *
 * Also writes a sibling .jsonl copy next to dest.md (same basename) when
 * the source path differs from that sibling — so GitHub holds both formats.
 *
 * IMPORTANT — Cursor Chat Transfer:
 *   Output .md / .jsonl are NOT importable via "Import Chats".
 *   That extension only accepts *.cursor-chat.json (allComposers/composers/bubbles)
 *   produced by its own Export on the machine where the chat lives.
 *   Use @docs/chat-exports/*.md for cross-PC context instead.
 *   See docs/chat-exports/README.md.
 *
 * Example (this Work PC session):
 *   node scripts/export-agent-chat.js ^
 *     "%USERPROFILE%\.cursor\projects\c-kadim-experience-engine\agent-transcripts\fe7278b9-b5ba-4d8d-a95e-c2c5e811d5a2\fe7278b9-b5ba-4d8d-a95e-c2c5e811d5a2.jsonl" ^
 *     docs/chat-exports/2026-07-28-wp-integration-session.md
 */

const fs = require("fs");
const path = require("path");

const src = process.argv[2];
const dest = process.argv[3];

if (!src || !dest) {
    console.error(
        "Usage: node scripts/export-agent-chat.js <src.jsonl> <dest.md>"
    );
    process.exit(1);
}

const srcAbs = path.resolve(src);
const destAbs = path.resolve(dest);

if (!fs.existsSync(srcAbs)) {
    console.error("Source not found:", srcAbs);
    process.exit(1);
}

const stamp = new Date();
const isoDate = stamp.toISOString().slice(0, 10);
const transcriptId = path.basename(path.dirname(srcAbs));

const lines = fs.readFileSync(srcAbs, "utf8").split(/\r?\n/).filter(Boolean);
const parts = [];

parts.push("# Chat Export — Kadim Experience Engine");
parts.push("");
parts.push("**Date:** " + isoDate);
parts.push("**Source transcript:** `" + transcriptId + "`");
parts.push("**Purpose:** Portable backup (Cursor chats do not sync across accounts/PCs).");
parts.push("");
parts.push(
    "Başka bir makinede bağlam için bu dosyayı veya kardeş `.jsonl` yedeğini aç: " +
        "`@" +
        path.relative(process.cwd(), destAbs).replace(/\\/g, "/") +
        "`"
);
parts.push("");
parts.push("---");
parts.push("");

let n = 0;

for (let i = 0; i < lines.length; i++) {
    let obj;
    try {
        obj = JSON.parse(lines[i]);
    } catch (e) {
        continue;
    }

    const role = obj.role || obj.type || "";
    if (role !== "user" && role !== "assistant") continue;

    const msg = obj.message || obj;
    const texts = [];
    const content = msg.content;

    if (typeof content === "string") {
        texts.push(content);
    } else if (Array.isArray(content)) {
        for (let j = 0; j < content.length; j++) {
            const c = content[j];
            if (!c) continue;
            if (typeof c === "string") texts.push(c);
            else if (c.type === "text" && c.text) texts.push(c.text);
            else if (c.text) texts.push(c.text);
        }
    }

    let text = texts.join("\n").trim();
    if (!text) continue;

    text = text.replace(/<timestamp>[\s\S]*?<\/timestamp>\s*/g, "");
    /* Drop giant tool payloads — keep readable dialogue */
    if (text.length > 12000) {
        text = text.slice(0, 12000) + "\n\n…[truncated]…";
    }

    n += 1;
    parts.push(role === "user" ? "## User (" + n + ")" : "## Assistant (" + n + ")");
    parts.push("");
    parts.push(text);
    parts.push("");
    parts.push("---");
    parts.push("");
}

fs.mkdirSync(path.dirname(destAbs), { recursive: true });
fs.writeFileSync(destAbs, parts.join("\n"), "utf8");

const jsonlSibling = destAbs.replace(/\.md$/i, ".jsonl");
if (path.resolve(jsonlSibling) !== srcAbs) {
    fs.copyFileSync(srcAbs, jsonlSibling);
    console.log("Copied JSONL", jsonlSibling, "bytes", fs.statSync(jsonlSibling).size);
}

console.log("Wrote", destAbs, "entries", n, "bytes", fs.statSync(destAbs).size);
