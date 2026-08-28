#!/usr/bin/env node
// Reads logged review feedback and either prints summary stats, or (with
// --propose) makes one Claude call to draft a suggested SYSTEM_PROMPT
// revision to a file for a human to read and merge by hand.
//
// This never edits lib/system-prompt.js itself — the loop is
// feedback -> proposal -> human review -> manual merge, on purpose.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { SYSTEM_PROMPT } from "../lib/system-prompt.js";

const LOG_FILE = path.join(process.cwd(), "data", "feedback.jsonl");
const PROPOSAL_FILE = path.join(process.cwd(), "data", "prompt-proposal.md");

async function loadEntries() {
  let raw;
  try {
    raw = await readFile(LOG_FILE, "utf8");
  } catch {
    return [];
  }
  return raw
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function summarize(entries) {
  const total = entries.length;
  const helpful = entries.filter((e) => e.helpful).length;
  const byVerdict = {};
  const badPrinciples = {};
  for (const e of entries) {
    byVerdict[e.verdict] = (byVerdict[e.verdict] ?? 0) + 1;
    if (!e.helpful) {
      for (const p of e.principles ?? []) badPrinciples[p] = (badPrinciples[p] ?? 0) + 1;
    }
  }
  return { total, helpful, byVerdict, badPrinciples };
}

async function propose(entries) {
  const negative = entries.filter((e) => !e.helpful).slice(-15);
  if (negative.length === 0) {
    console.log("No negative feedback to learn from yet — skipping proposal.");
    return;
  }

  const examples = negative
    .map((e, i) => `${i + 1}. verdict=${e.verdict}, findings on [${e.principles.join(", ")}]\ncode:\n${e.code}`)
    .join("\n\n");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5",
      max_tokens: 600,
      system:
        "You improve system prompts for an OOP code reviewer. You'll be shown the CURRENT prompt and a batch of reviews users marked unhelpful. Suggest a revised prompt that would have done better on these cases, staying close to the original length and JSON contract. Output ONLY the revised prompt text, nothing else.",
      messages: [
        {
          role: "user",
          content: `CURRENT PROMPT:\n${SYSTEM_PROMPT}\n\nUNHELPFUL REVIEWS:\n${examples}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    console.error(`Proposal call failed: ${response.status}`);
    return;
  }

  const data = await response.json();
  const proposed = data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");

  const doc = `# Prompt proposal (${new Date().toISOString()})\n\nBased on ${negative.length} unhelpful review(s). Review by hand before merging into lib/system-prompt.js.\n\n## Current\n\n\`\`\`\n${SYSTEM_PROMPT}\n\`\`\`\n\n## Proposed\n\n\`\`\`\n${proposed}\n\`\`\`\n`;
  await writeFile(PROPOSAL_FILE, doc, "utf8");
  console.log(`Wrote proposal to ${PROPOSAL_FILE} — read it, edit lib/system-prompt.js yourself if it's an improvement.`);
}

const entries = await loadEntries();
const stats = summarize(entries);

console.log(`Feedback entries: ${stats.total}`);
console.log(`Helpful: ${stats.helpful} / ${stats.total}`);
console.log("By verdict:", stats.byVerdict);
console.log("Principles flagged in unhelpful reviews:", stats.badPrinciples);

if (process.argv.includes("--propose")) {
  await propose(entries);
}
