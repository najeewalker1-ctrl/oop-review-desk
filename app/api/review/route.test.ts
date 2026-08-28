import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { POST } from "./route";

function request(body: unknown) {
  return new Request("http://localhost/api/review", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

describe("POST /api/review", () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = "test-key";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns 400 when code is missing", async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(400);
  });

  it("returns 400 when code is blank", async () => {
    const res = await POST(request({ code: "   " }));
    expect(res.status).toBe(400);
  });

  it("forwards the model's text on success", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: "text", text: '{"verdict":"ship_it"}' }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await POST(request({ code: "class Foo {}" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.text).toBe('{"verdict":"ship_it"}');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    expect(init.headers["x-api-key"]).toBe("test-key");
    expect(init.headers["anthropic-version"]).toBeTruthy();
  });

  it("returns 502 when the upstream call fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const res = await POST(request({ code: "class Foo {}" }));
    expect(res.status).toBe(502);
  });
});
