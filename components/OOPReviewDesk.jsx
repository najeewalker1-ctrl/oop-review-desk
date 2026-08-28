"use client";

import { useState } from "react";
import { PRINCIPLES, VERDICTS, parseReview } from "@/lib/oop-review";

/**
 * OOP Review Desk
 * Paste code, get a senior-engineer review focused exclusively on
 * object-oriented design: SOLID, encapsulation, coupling, composition.
 * One Claude call per review; the model must answer in strict JSON so
 * the UI can render findings as structured annotations.
 */

/* ---------------------------------------------------------------- domain */

/** Deliberately flawed snippets so first-time users can see a real review. */
const EXAMPLES = [
  {
    name: "OrderManager (God class)",
    code: `class OrderManager {
  constructor() {
    this.orders = [];
    this.db = new MySQLConnection("prod");
  }
  createOrder(items, user) {
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    const order = { items, user, total, status: "new" };
    this.orders.push(order);
    this.db.query("INSERT INTO orders ...", order);
    fetch("https://mail.internal/send", {
      method: "POST",
      body: JSON.stringify({ to: user.email, subject: "Order received" }),
    });
    console.log("order created", order);
    return order;
  }
  applyDiscount(order, code) {
    if (code === "SAVE10") order.total = order.total * 0.9;
    else if (code === "SAVE20") order.total = order.total * 0.8;
    else if (code === "VIP") order.total = order.total * 0.5;
  }
}`,
  },
  {
    name: "Square extends Rectangle (LSP trap)",
    code: `class Rectangle {
  setWidth(w) { this.width = w; }
  setHeight(h) { this.height = h; }
  area() { return this.width * this.height; }
}

class Square extends Rectangle {
  setWidth(w) { this.width = w; this.height = w; }
  setHeight(h) { this.width = h; this.height = h; }
}

function stretch(rect) {
  rect.setWidth(4);
  rect.setHeight(5);
  return rect.area(); // caller expects 20
}`,
  },
];

/* ------------------------------------------------------------------- api */

async function requestReview(code) {
  const response = await fetch("/api/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  const { text } = await response.json();
  return parseReview(text);
}

async function sendFeedback(code, review, helpful) {
  await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, review, helpful }),
  }).catch(() => {});
}

/* -------------------------------------------------------------------- ui */

const styles = `
  :root {
    --vellum: #EDF0F3;
    --card: #FFFFFF;
    --ink: #1B2733;
    --ink-soft: #5A6B7B;
    --redpen: #B92D2D;
    --draft: #2D5BA9;
    --approve: #1E7A4C;
    --rule: #C7D0DA;
    --mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace;
    --serif: "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
    --sans: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  * { box-sizing: border-box; margin: 0; }
  .desk {
    min-height: 100vh;
    background:
      linear-gradient(var(--rule) 1px, transparent 1px) 0 0 / 100% 32px,
      var(--vellum);
    color: var(--ink);
    font-family: var(--sans);
    padding: 0 20px 64px;
  }
  .masthead {
    max-width: 1100px; margin: 0 auto; padding: 28px 0 20px;
    border-bottom: 3px double var(--ink);
    display: flex; justify-content: space-between; align-items: baseline; gap: 16px; flex-wrap: wrap;
  }
  .masthead h1 { font-family: var(--serif); font-size: clamp(26px, 4vw, 38px); font-weight: 600; letter-spacing: -0.01em; }
  .masthead .docno { font-family: var(--mono); font-size: 12px; color: var(--ink-soft); text-transform: uppercase; letter-spacing: 0.12em; }
  .columns { max-width: 1100px; margin: 28px auto 0; display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
  @media (max-width: 860px) { .columns { grid-template-columns: 1fr; } }

  .panel-label { font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ink-soft); margin-bottom: 8px; }
  textarea.listing {
    width: 100%; min-height: 380px; resize: vertical;
    background: var(--card); color: var(--ink);
    border: 1px solid var(--rule); border-radius: 2px;
    padding: 16px; font-family: var(--mono); font-size: 13px; line-height: 1.6;
  }
  textarea.listing:focus-visible { outline: 2px solid var(--draft); outline-offset: 1px; }
  .controls { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; align-items: center; }
  button { font-family: var(--sans); border-radius: 2px; cursor: pointer; font-size: 14px; }
  button:focus-visible { outline: 2px solid var(--draft); outline-offset: 2px; }
  .submit {
    background: var(--ink); color: var(--vellum); border: 1px solid var(--ink);
    padding: 10px 22px; font-weight: 600; letter-spacing: 0.02em;
  }
  .submit:disabled { opacity: 0.5; cursor: wait; }
  .example { background: transparent; color: var(--draft); border: 1px dashed var(--draft); padding: 9px 14px; }

  .review { position: relative; }
  .stamp {
    display: inline-block; padding: 6px 18px; margin-bottom: 16px;
    font-family: var(--mono); font-weight: 700; font-size: 18px; letter-spacing: 0.18em;
    border: 3px solid currentColor; border-radius: 3px;
    transform: rotate(-2deg); mix-blend-mode: multiply;
  }
  .summary { font-family: var(--serif); font-size: 17px; line-height: 1.55; margin-bottom: 20px; }
  .finding {
    background: var(--card); border: 1px solid var(--rule); border-left: 4px solid var(--redpen);
    border-radius: 2px; padding: 14px 16px; margin-bottom: 14px;
  }
  .finding.nit { border-left-color: var(--draft); }
  .finding-head { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; margin-bottom: 6px; }
  .finding-head strong { font-size: 15px; }
  .principle { font-family: var(--mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--redpen); white-space: nowrap; }
  .finding.nit .principle { color: var(--draft); }
  .excerpt {
    font-family: var(--mono); font-size: 12px; line-height: 1.5; white-space: pre-wrap;
    background: var(--vellum); border-left: 2px solid var(--rule);
    padding: 8px 10px; margin: 8px 0; color: var(--ink-soft);
    text-decoration: underline wavy var(--redpen) 1px; text-underline-offset: 4px;
  }
  .why, .fix { font-size: 14px; line-height: 1.55; }
  .fix { margin-top: 6px; }
  .fix::before { content: "Fix - "; font-weight: 700; color: var(--approve); }
  .sketch-label { margin-top: 24px; }
  pre.sketch {
    background: var(--ink); color: #E8EDF2; border-radius: 2px;
    padding: 16px; font-family: var(--mono); font-size: 12.5px; line-height: 1.6;
    overflow-x: auto; white-space: pre-wrap;
  }
  .feedback { display: flex; align-items: center; gap: 10px; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--rule); }
  .feedback span { font-family: var(--mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-soft); }
  .feedback button { background: transparent; border: 1px solid var(--rule); padding: 5px 10px; font-size: 15px; line-height: 1; }
  .feedback button[aria-pressed="true"] { border-color: var(--ink); background: var(--vellum); }
  .feedback button:disabled { opacity: 0.4; cursor: default; }
  .empty, .error-note { font-family: var(--serif); font-size: 16px; line-height: 1.6; color: var(--ink-soft); padding: 24px 0; }
  .error-note { color: var(--redpen); }
  .reviewing { font-family: var(--mono); font-size: 13px; color: var(--ink-soft); padding: 24px 0; }
  @media (prefers-reduced-motion: no-preference) {
    .reviewing::after { content: ""; animation: dots 1.2s steps(4) infinite; }
    @keyframes dots { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75% { content: "..."; } }
  }
`;

function Finding({ finding }) {
  return (
    <article className={`finding ${finding.severity === "nit" ? "nit" : ""}`}>
      <div className="finding-head">
        <strong>{finding.title}</strong>
        <span className="principle">{PRINCIPLES[finding.principle]} · {finding.severity}</span>
      </div>
      {finding.excerpt && <div className="excerpt">{finding.excerpt}</div>}
      <p className="why">{finding.why}</p>
      <p className="fix">{finding.fix}</p>
    </article>
  );
}

function ReviewPanel({ status, review, error, rating, onRate }) {
  if (status === "idle")
    return (
      <p className="empty">
        No review on file. Paste a class you suspect is doing too much — or load an
        example listing — and submit it for review.
      </p>
    );
  if (status === "reviewing") return <p className="reviewing" aria-live="polite">Reviewer is reading the listing</p>;
  if (status === "error")
    return <p className="error-note">Review failed: {error}. Submit the listing again.</p>;

  const verdict = VERDICTS[review.verdict];
  return (
    <div className="review">
      <span className="stamp" style={{ color: verdict.color }}>{verdict.label}</span>
      <p className="summary">{review.summary}</p>
      {review.findings.map((f, i) => <Finding key={i} finding={f} />)}
      {review.refactor_sketch && (
        <>
          <p className="panel-label sketch-label">Suggested shape</p>
          <pre className="sketch">{review.refactor_sketch}</pre>
        </>
      )}
      <div className="feedback">
        <span>Was this review useful?</span>
        <button
          type="button"
          aria-pressed={rating === true}
          disabled={rating !== null}
          onClick={() => onRate(true)}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={rating === false}
          disabled={rating !== null}
          onClick={() => onRate(false)}
        >
          No
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("idle");
  const [review, setReview] = useState(null);
  const [error, setError] = useState(null);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [rating, setRating] = useState(null);

  const loadExample = () => {
    setCode(EXAMPLES[exampleIndex].code);
    setExampleIndex((exampleIndex + 1) % EXAMPLES.length);
  };

  const submit = async () => {
    setStatus("reviewing");
    setRating(null);
    try {
      setReview(await requestReview(code));
      setStatus("done");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  };

  const rate = (helpful) => {
    setRating(helpful);
    sendFeedback(code, review, helpful);
  };

  return (
    <div className="desk">
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <header className="masthead">
        <h1>OOP Review Desk</h1>
        <span className="docno">Design review · SOLID · Encapsulation · Coupling</span>
      </header>
      <main className="columns">
        <section aria-label="Code under review">
          <p className="panel-label">Listing under review</p>
          <textarea
            className="listing"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            placeholder="Paste a class, module, or hierarchy. Any language."
            aria-label="Code to review"
          />
          <div className="controls">
            <button className="submit" onClick={submit} disabled={status === "reviewing" || !code.trim()}>
              Submit for review
            </button>
            <button className="example" onClick={loadExample}>
              Load example: {EXAMPLES[exampleIndex].name}
            </button>
          </div>
        </section>
        <section aria-label="Review">
          <p className="panel-label">Reviewer's annotations</p>
          <ReviewPanel status={status} review={review} error={error} rating={rating} onRate={rate} />
        </section>
      </main>
    </div>
  );
}
