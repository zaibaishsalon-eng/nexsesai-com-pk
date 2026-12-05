export type DirectChatProvider = "openai" | "gemini";
export type DirectChatMessage = { role: "user" | "assistant"; content: string };

type StreamOptions = {
  provider: DirectChatProvider;
  apiKey: string;
  messages: DirectChatMessage[];
  maxTokens: number;
  deepSearch?: boolean;
  signal: AbortSignal;
  onToken: (token: string) => void;
};

const getToken = (provider: DirectChatProvider, payload: unknown) => {
  if (!payload || typeof payload !== "object") return "";
  const data = payload as Record<string, any>;
  if (provider === "openai") {
    const content = data.choices?.[0]?.delta?.content;
    if (typeof content === "string") return content;
    if (Array.isArray(content)) return content.map((part) => part?.text ?? "").join("");
    return "";
  }
  return (data.candidates?.[0]?.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("");
};

export const streamDirectChat = async ({ provider, apiKey, messages, maxTokens, deepSearch = false, signal, onToken }: StreamOptions) => {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) throw new Error("Enter a personal API key first");

  const endpoint = provider === "openai"
    ? "https://api.openai.com/v1/chat/completions"
    : "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (provider === "openai") headers.Authorization = `Bearer ${trimmedKey}`;
  else headers["x-goog-api-key"] = trimmedKey;
  const systemPrompt = `You are Nexses, a helpful and clear AI assistant. Answer accurately and format responses in readable markdown.${deepSearch ? " Use deep search mode: reason carefully, consider multiple angles, and return a thorough, well-structured response." : ""}`;

  const body = provider === "openai"
    ? {
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        max_tokens: Math.min(8192, Math.max(256, Math.floor(maxTokens))),
        stream: true,
      }
    : {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        generationConfig: { maxOutputTokens: Math.min(8192, Math.max(256, Math.floor(maxTokens))) },
      };

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${provider === "openai" ? "OpenAI" : "Gemini"} returned an error (${response.status}). Check the key and provider account.`);
  }
  if (!response.body) throw new Error("The AI provider returned no response stream");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let assembled = "";
  let finished = false;
  const consumeLine = (line: string) => {
    const normalized = line.endsWith("\r") ? line.slice(0, -1) : line;
    if (!normalized.startsWith("data:")) return;
    const data = normalized.slice(5).trim();
    if (!data || data === "[DONE]") {
      if (data === "[DONE]") finished = true;
      return;
    }
    try {
      const token = getToken(provider, JSON.parse(data));
      if (token) {
        assembled += token;
        onToken(token);
      }
    } catch {
      // Ignore non-JSON provider event lines.
    }
  };

  while (!finished) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline !== -1) {
      consumeLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim()) consumeLine(buffer);
  return assembled;
};