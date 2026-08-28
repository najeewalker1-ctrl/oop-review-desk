import { describe, it, expect, afterEach } from "vitest";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { POST } from "./route";

const LOG_FILE = path.join(process.cwd(), "data", "feedback.jsonl");

function request(body: unknown) {
  return new Request("http://localhost/api/feedback", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("POST /api/feedback", () => {
  afterEach(async () => {
    await rm(LOG_FILE, { force: true });
  });

  it("returns 400 when required fields are missing", async () => {
    const res = await POST(request({ helpful: true }));
    expect(res.status).toBe(400);
  });

  it("appends a JSONL entry with the review shape reduced to essentials", async () => {
    const review = {
      verdict: "blocker",
      findings: [{ principle: "LSP" }, { principle: "SRP" }],
    };
    const res = await POST(request({ code: "class Foo {}", review, helpful: false }));
    expect(res.status).toBe(200);

    const contents = await readFile(LOG_FILE, "utf8");
    const entry = JSON.parse(contents.trim().split("\n").pop()!);
    expect(entry.helpful).toBe(false);
    expect(entry.verdict).toBe("blocker");
    expect(entry.findingCount).toBe(2);
    expect(entry.principles).toEqual(["LSP", "SRP"]);
    expect(entry.code).toBe("class Foo {}");
  });

  it("truncates long code snippets to 4000 chars", async () => {
    const longCode = "x".repeat(5000);
    await POST(request({ code: longCode, review: { verdict: "ship_it", findings: [] }, helpful: true }));
    const contents = await readFile(LOG_FILE, "utf8");
    const entry = JSON.parse(contents.trim());
    expect(entry.code.length).toBe(4000);
  });
});
