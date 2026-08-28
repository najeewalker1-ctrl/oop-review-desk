import { describe, it, expect } from "vitest";
import { parseReview } from "./oop-review.js";

const validReview = {
  verdict: "blocker",
  summary: "Bad design.",
  findings: [
    { principle: "LSP", severity: "major", title: "t", excerpt: "e", why: "w", fix: "f" },
    { principle: "SRP", severity: "blocker", title: "t2", excerpt: "e2", why: "w2", fix: "f2" },
  ],
  refactor_sketch: "class Foo {}",
};

describe("parseReview", () => {
  it("parses a clean JSON reply", () => {
    const review = parseReview(JSON.stringify(validReview));
    expect(review.verdict).toBe("blocker");
    expect(review.findings).toHaveLength(2);
  });

  it("strips markdown code fences", () => {
    const review = parseReview("```json\n" + JSON.stringify(validReview) + "\n```");
    expect(review.verdict).toBe("blocker");
  });

  it("strips stray preamble/postamble text", () => {
    const review = parseReview("Here you go:\n" + JSON.stringify(validReview) + "\nHope that helps!");
    expect(review.verdict).toBe("blocker");
  });

  it("sorts findings by severity: blocker, major, nit", () => {
    const review = parseReview(JSON.stringify(validReview));
    expect(review.findings.map((f) => f.severity)).toEqual(["blocker", "major"]);
  });

  it("drops findings with an unknown principle or severity", () => {
    const withJunk = {
      ...validReview,
      findings: [
        ...validReview.findings,
        { principle: "NOT_REAL", severity: "major", title: "x", excerpt: "x", why: "x", fix: "x" },
        { principle: "SRP", severity: "not_a_severity", title: "x", excerpt: "x", why: "x", fix: "x" },
      ],
    };
    const review = parseReview(JSON.stringify(withJunk));
    expect(review.findings).toHaveLength(2);
  });

  it("defaults findings to an empty array when absent", () => {
    const { findings, ...rest } = validReview;
    const review = parseReview(JSON.stringify(rest));
    expect(review.findings).toEqual([]);
  });

  it("throws when there is no JSON object in the reply", () => {
    expect(() => parseReview("not json at all")).toThrow("No JSON object in reply");
  });

  it("throws on an unknown verdict", () => {
    const bad = { ...validReview, verdict: "meh" };
    expect(() => parseReview(JSON.stringify(bad))).toThrow(/Unknown verdict/);
  });
});
