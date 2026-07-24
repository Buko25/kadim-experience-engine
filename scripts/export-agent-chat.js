"use strict";

const fs = require("fs");
const path = require("path");

const src = process.argv[2];
const dest = process.argv[3];

if (!src || !dest) {
    console.error("Usage: node export-chat.js <src.jsonl> <dest.md>");
    process.exit(1);
}

const lines = fs.readFileSync(src, "utf8").split(/\r?\n/).filter(Boolean);
const parts = [];

parts.push("# Chat Export — Kadim Experience Engine (Work PC)");
parts.push("");
parts.push("**Date:** 2026-07-23");
parts.push("**Source:** local agent-transcripts (fe7278b9…)");
parts.push("");
parts.push(
    "Cursor sohbetleri hesaba sync olmaz. Bu dosya taşınabilir yedektir. " +
    "Ev PC: `@docs/chat-exports/2026-07-23-work-pc-session.md` ile bağlam ver."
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

fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, parts.join("\n"), "utf8");
console.log("Wrote", dest, "entries", n, "bytes", fs.statSync(dest).size);
