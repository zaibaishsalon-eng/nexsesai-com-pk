import { afterEach, describe, expect, it, vi } from "vitest";
import { streamDirectChat } from "./directChat";

const abortSignal = () => new AbortController().signal;

describe("direct personal-key chat", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("streams OpenAI responses without sending a request when the key is blank", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(streamDirectChat({
      provider: "openai",
      apiKey: " ",
      messages: [{ role: "user", content: "Hello" }],
      maxTokens: 1024,
      signal: abortSignal(),
      onToken: () => undefined,
    })).rejects.toThrow("Enter a personal API key first");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends OpenAI requests directly and emits streamed text", async () => {
    const chunks = [
      `data: ${JSON.stringify({ choices: [{ delta: { content: "Hello " } }] })}\n\n`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: "there" } }] })}\n\n`,
      "data: [DONE]\n\n",
    ];
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response(body, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const tokens: string[] = [];
    const result = await streamDirectChat({
      provider: "openai",
      apiKey: "test-key-only",
      messages: [{ role: "user", content: "Hello" }],
      maxTokens: 1024,
      deepSearch: true,
      signal: abortSignal(),
      onToken: (token) => tokens.push(token),
    });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    const payload = JSON.parse(String(options.body));
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect((options.headers as Record<string, string>).Authorization).toBe("Bearer test-key-only");
    expect(payload.messages[0].content).toContain("deep search mode");
    expect(result).toBe("Hello there");
    expect(tokens).toEqual(["Hello ", "there"]);
  });

  it("uses the Gemini streaming endpoint and Google key header", async () => {
    const chunk = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Gemini reply" }] } }] })}\n\n`;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(chunk));
        controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response(body, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await streamDirectChat({
      provider: "gemini",
      apiKey: "test-gemini-key",
      messages: [{ role: "user", content: "Hello" }],
      maxTokens: 1024,
      signal: abortSignal(),
      onToken: () => undefined,
    });
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent");
    expect((options.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-gemini-key");
    expect(result).toBe("Gemini reply");
  });
});