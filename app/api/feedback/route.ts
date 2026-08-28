import { NextResponse } from "next/server";
import { mkdir, appendFile } from "node:fs/promises";
import path from "node:path";

const LOG_DIR = path.join(process.cwd(), "data");
const LOG_FILE = path.join(LOG_DIR, "feedback.jsonl");

export async function POST(request: Request) {
  const { code, review, helpful } = await request.json();
  if (typeof helpful !== "boolean" || !review || typeof code !== "string") {
    return NextResponse.json({ error: "Missing code, review, or helpful" }, { status: 400 });
  }

  const entry = {
    timestamp: new Date().toISOString(),
    helpful,
    verdict: review.verdict,
    findingCount: Array.isArray(review.findings) ? review.findings.length : 0,
    principles: Array.isArray(review.findings) ? review.findings.map((f: { principle: string }) => f.principle) : [],
    code: code.slice(0, 4000),
  };

  await mkdir(LOG_DIR, { recursive: true });
  await appendFile(LOG_FILE, JSON.stringify(entry) + "\n", "utf8");

  return NextResponse.json({ ok: true });
}
