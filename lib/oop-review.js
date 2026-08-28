export const PRINCIPLES = {
  SRP: "Single Responsibility",
  OCP: "Open/Closed",
  LSP: "Liskov Substitution",
  ISP: "Interface Segregation",
  DIP: "Dependency Inversion",
  ENCAPSULATION: "Encapsulation",
  COUPLING: "Coupling & Cohesion",
  COMPOSITION: "Composition over Inheritance",
};

export const VERDICTS = {
  blocker: { label: "DO NOT MERGE", color: "var(--redpen)" },
  needs_work: { label: "NEEDS WORK", color: "var(--draft)" },
  ship_it: { label: "SHIP IT", color: "var(--approve)" },
};

export const SEVERITY_ORDER = { blocker: 0, major: 1, nit: 2 };

/** Extract the JSON object from a model reply that may include stray text. */
export function parseReview(raw) {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object in reply");
  const review = JSON.parse(cleaned.slice(start, end + 1));
  if (!VERDICTS[review.verdict]) throw new Error(`Unknown verdict: ${review.verdict}`);
  review.findings = (review.findings ?? [])
    .filter((f) => PRINCIPLES[f.principle] && SEVERITY_ORDER[f.severity] !== undefined)
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return review;
}
