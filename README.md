# OOP Review Desk

A focused code review tool: paste a class, module, or hierarchy and get back a
structured, senior-engineer-style review of its **object-oriented design** —
SOLID principles, encapsulation, coupling/cohesion, and composition vs.
inheritance. Nothing else. No style nits, no formatting opinions — just
whether the design will hold up.

Each review runs as a single call to Claude, constrained to return strict
JSON, which the UI renders as a stamped verdict ("DO NOT MERGE" / "NEEDS
WORK" / "SHIP IT") with per-finding annotations and a short refactor sketch.

## Why this exists

Most AI code review tools try to catch everything — bugs, style, security,
performance — in one pass, which makes the output noisy and hard to act on.
This one does exactly one job: tell you whether the *shape* of your classes
is going to cause pain later, and show you the concrete refactor move for
each problem it finds.

## Features

- **Scoped review** — SRP, OCP, LSP, ISP, DIP, encapsulation, coupling, and
  composition-over-inheritance. Nothing outside that scope.
- **Structured findings** — each finding cites the exact offending
  line(s), why it hurts, and the specific fix, sorted blocker → major → nit.
- **Two built-in examples** — a God-class (`OrderManager`) and a classic LSP
  trap (`Square extends Rectangle`) to try before pasting your own code.
- **Feedback loop** — mark any review helpful or not; feedback is logged
  locally and a separate script can draft (never auto-apply) a revised
  prompt from patterns in what wasn't helpful. See
  [Feedback & prompt refinement](#feedback--prompt-refinement).
- **Server-side API key** — the Anthropic key never reaches the browser; all
  calls go through a Next.js API route.

## Stack

- [Next.js 14](https://nextjs.org/) (App Router) + React 18
- Server-side API route calling the [Claude](https://www.anthropic.com/claude) Messages API (`claude-sonnet-5`)
- [Vitest](https://vitest.dev/) for unit + integration tests
- No database, no auth — single-user local tool by design

## Getting started

Requires Node 18.17+ and an [Anthropic API key](https://console.anthropic.com/).

```bash
git clone https://github.com/najeewalker1-ctrl/oop-review-desk.git
cd oop-review-desk
npm install
```

Create `.env.local` in the project root:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Then run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), paste a class, or click
"Load example" to try one of the built-in flawed snippets.

## Testing

```bash
npm test
```

Covers the JSON-parsing/validation logic (`lib/oop-review.js`) and both API
routes (`/api/review`, `/api/feedback`) with the Anthropic call mocked — no
network access or API key needed to run the suite.

## Project structure

```
app/
  page.tsx                 entry point, renders the client component
  api/review/route.ts      server-side call to Claude; holds the API key
  api/feedback/route.ts    appends helpful/not-helpful ratings to data/feedback.jsonl
components/
  OOPReviewDesk.jsx         the whole UI: textarea, submit, review panel
lib/
  oop-review.js             PRINCIPLES/VERDICTS constants + parseReview (pure, tested)
  system-prompt.js          the review prompt, shared with the refine script
scripts/
  refine-prompt.mjs         reads feedback, prints stats, can draft a prompt revision
```

## Feedback & prompt refinement

Every review ends with a Yes/No "was this useful?" prompt. Answers are
appended to `data/feedback.jsonl` (gitignored — this is local usage data, not
something to publish).

```bash
npm run refine            # print helpfulness stats and which principles get flagged
npm run refine -- --propose   # also draft a revised prompt from recent negative feedback
```

`--propose` makes one Claude call and writes its suggestion to
`data/prompt-proposal.md`. It does **not** touch `lib/system-prompt.js`
itself — read the proposal, and if it's actually better, edit the prompt by
hand. The loop is feedback → draft → human review → manual merge, on
purpose: unsupervised prompt self-editing from a handful of thumbs-down
clicks would degrade as easily as it improves.

## Design notes

- The review prompt caps excerpt/explanation length explicitly (3 lines,
  one sentence) rather than relying solely on a large `max_tokens` — this
  keeps output size (and cost) predictable regardless of how big the pasted
  class is.
- `parseReview` strips markdown fences and stray pre/postamble text before
  parsing, and silently drops any finding with an unrecognized principle or
  severity rather than failing the whole review.

## License

MIT
