import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Sparkles, User, Telescope, Paperclip, X, Loader2, Mic, MicOff, Square, Copy, Check, ThumbsUp, ThumbsDown, FileDown, FileText, Settings2, KeyRound } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { canUseModel, recordUse, isLimitedModel, LIMIT_MESSAGE, hasUnrestricted, setByok, getAdminKey } from "@/lib/modelUsage";
import { downloadMarkdown, exportPdf } from "@/lib/exportUtils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { streamDirectChat, type DirectChatProvider } from "@/lib/directChat";

interface Msg { id?: string; role: "user" | "assistant"; content: string }
interface Attachment { url: string; name: string }

const MAX_MB = 50;
const isImageUrl = (u: string) => /\.(png|jpe?g|webp|gif|bmp|svg)(\?|$)/i.test(u);
const isImageName = (n: string) => /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(n);
const extractImageUrls = (text: string): string[] => {
  const urls = text.match(/https?:\/\/[^\s)]+/g) || [];
  return urls.filter(isImageUrl);
};

const CodeBlock = ({ code, lang }: { code: string; lang: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true); toast.success("Code copied");
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="relative my-2 rounded-xl border border-border bg-background/70 overflow-hidden whitespace-normal">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border text-xs text-muted-foreground">
        <span className="font-mono">{lang || "code"}</span>
        <button onClick={copy} className="flex items-center gap-1 rounded-md px-2 py-0.5 hover:bg-secondary hover:text-foreground transition-all duration-300">
          {copied ? <Check className="w-3 h-3 text-accent" /> : <Copy className="w-3 h-3" />}{copied ? "Copied" : "Copy Code"}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono whitespace-pre"><code>{code}</code></pre>
    </div>
  );
};

const renderContent = (text: string) => {
  const parts = text.split(/```/);
  return parts.map((part, i) => {
    if (i % 2 === 0) return <span key={i}>{part}</span>;
    const nl = part.indexOf("\n");
    const lang = nl > -1 ? part.slice(0, nl).trim() : "";
    const code = nl > -1 ? part.slice(nl + 1).replace(/\n$/, "") : part;
    return <CodeBlock key={i} code={code} lang={lang} />;
  });
};

const Chat = () => {
  const { user } = useAuth();

  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [deepSearch, setDeepSearch] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<Record<number, "up" | "down">>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [model, setModel] = useState(() => localStorage.getItem("nexses-default-model") ?? "nexses-fast");
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [apiProvider, setApiProvider] = useState<DirectChatProvider>("openai");
  const [apiKey, setApiKey] = useState("");
  const directChatReady = apiKey.trim().length > 0;
  const [limitHit, setLimitHit] = useState(() => !canUseModel(localStorage.getItem("nexses-default-model") ?? "nexses-fast"));
  const [plan, setPlan] = useState<string>("free");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const proLocked = plan === "free" && !hasUnrestricted() && !directChatReady;
  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("plan").eq("id", user.id).maybeSingle()
      .then(({ data }) => setPlan(data?.plan ?? "free"));
    // A validated personal API key (BYOK) unlocks Pro models in the UI too.
    supabase.functions.invoke("byok-token", { body: { action: "status" } })
      .then(({ data }) => { if (data?.hasKey) setByok(true); })
      .catch(() => {});
  }, [user]);
  useEffect(() => {
    if (proLocked && isLimitedModel(model)) setModel("nexses-fast");
  }, [proLocked, model]);
  const chooseModel = (m: string) => {
    if (proLocked && isLimitedModel(m)) { setUpgradeOpen(true); return; }
    setModel(m);
    localStorage.setItem("nexses-default-model", m);
    setLimitHit(!canUseModel(m));
  };
  const stopGenerating = () => abortRef.current?.abort();
  const [dragOver, setDragOver] = useState(false);
  const [listening, setListening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const toggleVoice = () => {
    const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error("Voice input is not supported in this browser"); return; }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    let baseText = input;
    rec.onresult = (e: any) => {
      let finalT = "";
      let interimT = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalT += t;
        else interimT += t;
      }
      if (finalT) baseText = (baseText ? baseText + " " : "") + finalT.trim();
      setInput((baseText + (interimT ? " " + interimT : "")).trim());
    };
    rec.onerror = (e: any) => {
      if (e.error !== "aborted") toast.error("Voice error: " + e.error);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try { rec.start(); setListening(true); toast.success("Listening… speak now"); }
    catch { setListening(false); }
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const loadConv = async (id: string) => {
    setConvId(id);
    const { data } = await supabase.from("messages").select("id,role,content").eq("conversation_id", id).order("created_at");
    setMessages((data ?? []).map((m) => ({ id: m.id, role: m.role as any, content: m.content })));
  };

  const newConv = () => {
    setConvId(null);
    setMessages([]);
    setAttachments([]);
  };

  const uploadFiles = async (files: FileList | File[]) => {
    if (!user) return;
    const arr = Array.from(files);
    setUploading(true);
    try {
      for (const f of arr) {
        if (f.size < 1024) { toast.error(`${f.name}: minimum 1 KB`); continue; }
        if (f.size > MAX_MB * 1024 * 1024) { toast.error(`${f.name}: max ${MAX_MB} MB`); continue; }
        const ext = f.name.split(".").pop() || "bin";
        const path = `${user.id}/chat/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("user-images").upload(path, f, { contentType: f.type });
        if (error) { toast.error(`Upload failed: ${f.name}`); continue; }
        const { data } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
        setAttachments((prev) => [...prev, { url: data.signedUrl, name: f.name }]);
      }
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  };

  const send = async () => {
    const text = input.trim();
    if ((!text && attachments.length === 0) || streaming || !user) return;
    const directApiKey = apiKey.trim();
    const directProvider = directApiKey ? apiProvider : null;
    if (!directProvider && !canUseModel(model)) { setLimitHit(true); toast.error(LIMIT_MESSAGE); return; }
    if (!directProvider) recordUse(model);
    
    setInput("");

    let activeConvId = convId;
    if (!activeConvId) {
      const title = (text || "Attachment").slice(0, 50);
      const { data, error } = await supabase.from("conversations").insert({ user_id: user.id, title }).select().single();
      if (error) { toast.error("Could not create conversation"); return; }
      activeConvId = data.id;
      setConvId(activeConvId);
    }

    let composed = text;
    if (attachments.length) {
      const lines = attachments.map((a) => `[Attached: ${a.name}] ${a.url}`).join("\n");
      composed = composed ? `${composed}\n\n${lines}` : lines;
    }
    const sentAttachments = attachments;
    setAttachments([]);

    const userMsg: Msg = { role: "user", content: composed };
    const newMsgs = [...messages, userMsg];
    setMessages([...newMsgs, { role: "assistant", content: "" }]);
    setStreaming(true);

    await supabase.from("messages").insert({ conversation_id: activeConvId, user_id: user.id, role: "user", content: composed });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Please sign in again");
        setStreaming(false);
        setMessages(newMsgs);
        return;
      }
      const controller = new AbortController();
      abortRef.current = controller;
      let assembled = "";
      const onToken = (token: string) => {
        assembled += token;
        setMessages((prev) => prev.map((message, index) => index === prev.length - 1 ? { ...message, content: assembled } : message));
      };

      if (directProvider) {
        await streamDirectChat({
          provider: directProvider,
          apiKey: directApiKey,
          messages: newMsgs.map(({ role, content }) => ({ role, content })),
          maxTokens: Number(localStorage.getItem("nexses-max-tokens") ?? 2048),
          signal: controller.signal,
          onToken,
        });
      } else {
        const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${session.access_token}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            messages: newMsgs.map(({ role, content }) => ({ role, content })),
            deepSearch,
            nexsesModel: model,
            adminKey: getAdminKey(),
            maxTokens: Number(localStorage.getItem("nexses-max-tokens") ?? 2048),
            attachments: sentAttachments.map((a) => a.url),
          }),
        });

        if (!resp.ok || !resp.body) {
          const errBody = await resp.json().catch(() => null) as { error?: string; code?: string } | null;
          if (errBody?.code === "pro_required") setUpgradeOpen(true);
          if (errBody?.error && (resp.status === 403 || errBody.code === "daily_limit" || errBody.code === "monthly_limit")) toast.error(errBody.error);
          else if (resp.status === 429) toast.error("Rate limit reached. Try again shortly.");
          else if (resp.status === 402) toast.error("AI credits exhausted.");
          else toast.error("Failed to get response");
          setStreaming(false);
          setMessages(newMsgs);
          return;
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let done = false;
        while (!done) {
          let chunk: ReadableStreamReadResult<Uint8Array>;
          try { chunk = await reader.read(); } catch { break; }
          const { done: isDone, value } = chunk;
          if (isDone) break;
          buf += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf("\n")) !== -1) {
            let line = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (!line.startsWith("data: ")) continue;
            const json = line.slice(6).trim();
            if (json === "[DONE]") { done = true; break; }
            try {
              const payload = JSON.parse(json);
              const content = payload.choices?.[0]?.delta?.content;
              if (content) onToken(content);
            } catch { buf = line + "\n" + buf; break; }
          }
        }
      }

      if (assembled) {
        await supabase.from("messages").insert({ conversation_id: activeConvId, user_id: user.id, role: "assistant", content: assembled });
        await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeConvId);
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      toast.error(e instanceof Error ? e.message : "Connection error");
      setMessages(newMsgs);
    } finally {
      setStreaming(false);
      abortRef.current = null;
      // Keep the sidebar usage bars in sync after every message.
      window.dispatchEvent(new Event("nexses-usage-updated"));
    }
  };

  return (
    <AppShell currentConvId={convId} onSelectConv={loadConv} onNewConv={newConv}>
      <div className="h-full flex flex-col"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-8 py-6 relative">
          {dragOver && (
            <div className="absolute inset-3 z-20 rounded-2xl border-2 border-dashed border-primary bg-primary/10 flex items-center justify-center pointer-events-none">
              <p className="text-primary font-semibold">Drop files to attach (1 KB – {MAX_MB} MB)</p>
            </div>
          )}
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 && (
              <div className="text-center py-20 space-y-5 animate-fade-in-up relative">
                <div className="hero-radial-glow" aria-hidden />
                <div className="relative w-20 h-20 rounded-3xl bg-gradient-primary mx-auto flex items-center justify-center glow animate-pulse-glow">
                  <Sparkles className="w-10 h-10 text-primary-foreground" />
                </div>
                <h2 className="relative font-display text-4xl md:text-5xl font-bold">How can I help today?</h2>
                <p className="relative text-muted-foreground">Ask anything, drop files, or enable Deep Search.</p>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 animate-fade-in-up ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
                <div className={`px-4 py-3 rounded-2xl max-w-[85%] whitespace-pre-wrap text-sm leading-relaxed ${m.role === "user" ? "bg-gradient-primary text-primary-foreground" : "glass"}`}>
                  {m.content ? renderContent(m.content) : (streaming && i === messages.length - 1 && (
                    <span className="flex gap-1 items-center py-1">
                      <span className="typing-dot" style={{ animationDelay: "0ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "150ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "300ms" }} />
                    </span>
                  ))}
                  {extractImageUrls(m.content).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {extractImageUrls(m.content).map((u, k) => (
                        <a key={k} href={u} target="_blank" rel="noreferrer"><img src={u} alt="attachment" className="max-h-48 rounded-lg border border-border/50" /></a>
                      ))}
                    </div>
                  )}
                  {m.role === "assistant" && m.content && !(streaming && i === messages.length - 1) && (
                    <div className="mt-2 flex gap-1 text-muted-foreground">
                      {(["up", "down"] as const).map((v) => {
                        const Icon = v === "up" ? ThumbsUp : ThumbsDown;
                        const on = feedback[i] === v;
                        return (
                          <button key={v} title={v === "up" ? "Good response" : "Bad response"}
                            onClick={() => { setFeedback((f) => ({ ...f, [i]: v })); toast.success("Thanks for your feedback"); }}
                            className={`p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground ${on ? "text-accent" : ""}`}>
                            <Icon className={`w-3.5 h-3.5 ${on ? "fill-current" : ""}`} />
                          </button>
                        );
                      })}
                      <button title="Copy response" onClick={async () => { await navigator.clipboard.writeText(m.content); setCopiedIdx(i); toast.success("Response copied"); setTimeout(() => setCopiedIdx((c) => (c === i ? null : c)), 1500); }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground">
                        {copiedIdx === i ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button title="Export as Markdown" onClick={() => { downloadMarkdown(m.content, `nexses-response-${i + 1}.md`); toast.success("Markdown downloaded"); }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground"><FileDown className="w-3.5 h-3.5" /></button>
                      <button title="Export as PDF" onClick={() => { if (exportPdf(m.content, "Nexses Response")) toast.success("Opening print view — choose “Save as PDF”"); else toast.error("Allow pop-ups to export PDF"); }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground"><FileText className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0"><User className="w-4 h-4" /></div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-border p-4 md:p-6">
          <div className="max-w-3xl mx-auto space-y-2">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((a, i) => {
                  const img = isImageName(a.name) || isImageUrl(a.url);
                  return (
                    <div key={i} className="relative glass rounded-lg overflow-hidden group">
                      {img ? <img src={a.url} alt={a.name} className="h-20 w-20 object-cover" /> : <div className="flex items-center gap-2 px-3 py-3 text-xs"><Paperclip className="w-3 h-3" /><span className="truncate max-w-[160px]">{a.name}</span></div>}
                      <button onClick={() => setAttachments((p) => p.filter((_, j) => j !== i))} className="absolute top-1 right-1 bg-background/80 hover:bg-background rounded-full p-0.5" title="Remove"><X className="w-3 h-3" /></button>
                    </div>
                  );
                })}
              </div>
            )}
            {limitHit && isLimitedModel(model) && !directChatReady && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm animate-fade-in-up">
                <span className="text-destructive font-medium">{LIMIT_MESSAGE}</span>
                <div className="flex gap-2 shrink-0"><Button size="sm" variant="ghost" onClick={() => chooseModel("nexses-fast")}>Use Nexses-Fast</Button><Button size="sm" asChild className="bg-gradient-primary text-primary-foreground border-0"><Link to="/pricing">View Pricing</Link></Button></div>
              </div>
            )}
            <div className="glass composer-glow rounded-2xl p-2 flex gap-2 items-end">
              <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
              <Button onClick={() => fileRef.current?.click()} disabled={uploading} size="icon" variant="ghost" className="shrink-0 btn-glow-hover" title="Attach (1 KB–50 MB)">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
              </Button>
              <Button onClick={() => (proLocked && !deepSearch ? setUpgradeOpen(true) : setDeepSearch((v) => !v))} size="sm" variant={deepSearch ? "default" : "ghost"}
                className={`shrink-0 gap-1.5 deep-toggle ${deepSearch ? "deep-toggle-on" : ""}`} title="Deep Search uses a stronger reasoning model"><Telescope className="w-4 h-4" /> Deep Search</Button>
              <Select value={model} onValueChange={chooseModel}>
                <SelectTrigger className="w-[132px] h-9 shrink-0 bg-transparent border-border/60 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nexses-fast">Nexses-Fast</SelectItem>
                  <SelectItem value="nexses-pro">{proLocked && <Lock className="w-3 h-3 inline mr-1" />}Nexses-Pro</SelectItem>
                  <SelectItem value="nexses-vision">{proLocked && <Lock className="w-3 h-3 inline mr-1" />}Nexses-Vision</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => setProviderModalOpen(true)} size="icon" variant={directChatReady ? "default" : "ghost"}
                className={`shrink-0 btn-glow-hover ${directChatReady ? "bg-accent/20 text-accent" : ""}`} aria-label="Configure personal AI key" title={directChatReady ? `Using your ${apiProvider === "openai" ? "OpenAI" : "Gemini"} key` : "Use your own AI key"}>
                <Settings2 className="h-4 w-4" />
              </Button>
              <Dialog open={providerModalOpen} onOpenChange={setProviderModalOpen}>
                <DialogContent className="glass">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-primary" /> Use your own AI key</DialogTitle>
                    <DialogDescription>Send requests directly to OpenAI or Google Gemini using your provider account. Provider rate limits and charges apply; Nexses daily chat limits are bypassed while this key is active.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3">
                    <label className="space-y-1.5 text-sm font-medium">AI provider
                      <Select value={apiProvider} onValueChange={(value) => setApiProvider(value as DirectChatProvider)}>
                        <SelectTrigger aria-label="AI provider"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="openai">OpenAI</SelectItem><SelectItem value="gemini">Google Gemini</SelectItem></SelectContent>
                      </Select>
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">Personal API key
                      <Input type="password" autoComplete="off" spellCheck={false} value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={apiProvider === "openai" ? "sk-…" : "AIza…"} className="bg-secondary/50 font-mono" />
                    </label>
                    <p className="text-xs text-muted-foreground">The key stays in this page’s memory only. It is not saved to localStorage or your account, and a page refresh clears it. Browser scripts can access a key while it is active.</p>
                    <p className="text-xs text-muted-foreground">Get a key: <a className="text-primary underline" href={apiProvider === "openai" ? "https://platform.openai.com/api-keys" : "https://aistudio.google.com/app/apikey"} target="_blank" rel="noreferrer">{apiProvider === "openai" ? "OpenAI API keys" : "Google AI Studio"}</a></p>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    {directChatReady && <Button variant="ghost" onClick={() => setApiKey("")}>Clear key</Button>}
                    <Button className="ml-auto bg-gradient-primary text-primary-foreground" onClick={() => setProviderModalOpen(false)}>{directChatReady ? "Use key for this session" : "Done"}</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
                <DialogContent className="glass">
                  <DialogHeader><DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4" /> Upgrade to Pro</DialogTitle><DialogDescription>Nexses-Pro, Nexses-Vision and Deep Search are for Pro users. Free accounts get Nexses-Fast with 50 messages and 10 images per day.</DialogDescription></DialogHeader>
                  <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setUpgradeOpen(false)}>Maybe later</Button><Button asChild className="bg-gradient-primary text-primary-foreground border-0"><Link to="/pricing">View Pricing</Link></Button></div>
                </DialogContent>
              </Dialog>
              <Textarea value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={listening ? "Listening…" : deepSearch ? "Ask deeply…" : "Message Nexses…"} rows={1}
                className="resize-none bg-transparent border-0 focus-visible:ring-0 min-h-[44px] max-h-40" />
              <Button onClick={toggleVoice} size="icon" variant={listening ? "default" : "ghost"} className={`shrink-0 btn-glow-hover ${listening ? "bg-destructive text-destructive-foreground animate-pulse" : ""}`} title={listening ? "Stop voice input" : "Voice input"}>
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
              {streaming && <Button onClick={stopGenerating} size="icon" variant="outline" title="Stop generating" className="shrink-0 animate-fade-in-up border-destructive/50 text-destructive hover:bg-destructive/10"><Square className="w-4 h-4 fill-current" /></Button>}
              <Button onClick={send} disabled={streaming || (!input.trim() && attachments.length === 0)} size="icon" className="bg-gradient-primary text-primary-foreground border-0 shrink-0 btn-glow-hover"><Send className="w-4 h-4" /></Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {directChatReady ? `Using your ${apiProvider === "openai" ? "OpenAI" : "Gemini"} key · saved history stays in Nexses` : deepSearch ? "Deep Search ON · stronger reasoning" : "Drop files anywhere or use the clip icon · 1 KB–50 MB"}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Chat;
            }
          } catch { buf = line + "\n" + buf; break; }
        }
      }

      if (assembled) {
        await supabase.from("messages").insert({ conversation_id: activeConvId, user_id: user.id, role: "assistant", content: assembled });
        await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeConvId);
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      toast.error("Connection error");
      setMessages(newMsgs);
    } finally {
      setStreaming(false);
      abortRef.current = null;
      // Keep the sidebar usage bars in sync after every message.
      window.dispatchEvent(new Event("nexses-usage-updated"));
    }
  };

  return (
    <AppShell currentConvId={convId} onSelectConv={loadConv} onNewConv={newConv}>
      <div className="h-full flex flex-col"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-8 py-6 relative">
          {dragOver && (
            <div className="absolute inset-3 z-20 rounded-2xl border-2 border-dashed border-primary bg-primary/10 flex items-center justify-center pointer-events-none">
              <p className="text-primary font-semibold">Drop files to attach (1 KB – {MAX_MB} MB)</p>
            </div>
          )}
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 && (
              <div className="text-center py-20 space-y-5 animate-fade-in-up relative">
                <div className="hero-radial-glow" aria-hidden />
                <div className="relative w-20 h-20 rounded-3xl bg-gradient-primary mx-auto flex items-center justify-center glow animate-pulse-glow">
                  <Sparkles className="w-10 h-10 text-primary-foreground" />
                </div>
                <h2 className="relative font-display text-4xl md:text-5xl font-bold">How can I help today?</h2>
                <p className="relative text-muted-foreground">Ask anything, drop files, or enable Deep Search.</p>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 animate-fade-in-up ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-primary-foreground" />
                  </div>
                )}
                <div className={`px-4 py-3 rounded-2xl max-w-[85%] whitespace-pre-wrap text-sm leading-relaxed ${
                  m.role === "user" ? "bg-gradient-primary text-primary-foreground" : "glass"
                }`}>
                  {m.content ? renderContent(m.content) : (streaming && i === messages.length - 1 && (
                    <span className="flex gap-1 items-center py-1">
                      <span className="typing-dot" style={{ animationDelay: "0ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "150ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "300ms" }} />
                    </span>
                  ))}
                  {extractImageUrls(m.content).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {extractImageUrls(m.content).map((u, k) => (
                        <a key={k} href={u} target="_blank" rel="noreferrer">
                          <img src={u} alt="attachment" className="max-h-48 rounded-lg border border-border/50" />
                        </a>
                      ))}
                    </div>
                  )}
                  {m.role === "assistant" && m.content && !(streaming && i === messages.length - 1) && (
                    <div className="mt-2 flex gap-1 text-muted-foreground">
                      {(["up", "down"] as const).map((v) => {
                        const Icon = v === "up" ? ThumbsUp : ThumbsDown;
                        const on = feedback[i] === v;
                        return (
                          <button key={v} title={v === "up" ? "Good response" : "Bad response"}
                            onClick={() => { setFeedback((f) => ({ ...f, [i]: v })); toast.success("Thanks for your feedback"); }}
                            className={`p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground ${on ? "text-accent" : ""}`}>
                            <Icon className={`w-3.5 h-3.5 ${on ? "fill-current" : ""}`} />
                          </button>
                        );
                      })}
                      <button title="Copy response"
                        onClick={async () => {
                          await navigator.clipboard.writeText(m.content);
                          setCopiedIdx(i);
                          toast.success("Response copied");
                          setTimeout(() => setCopiedIdx((c) => (c === i ? null : c)), 1500);
                        }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground">
                        {copiedIdx === i ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button title="Export as Markdown"
                        onClick={() => { downloadMarkdown(m.content, `nexses-response-${i + 1}.md`); toast.success("Markdown downloaded"); }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground">
                        <FileDown className="w-3.5 h-3.5" />
                      </button>
                      <button title="Export as PDF"
                        onClick={() => {
                          if (exportPdf(m.content, "Nexses Response")) toast.success("Opening print view — choose “Save as PDF”");
                          else toast.error("Allow pop-ups to export PDF");
                        }}
                        className="p-1 rounded-md transition-all duration-300 hover:bg-secondary hover:text-foreground">
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-border p-4 md:p-6">
          <div className="max-w-3xl mx-auto space-y-2">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((a, i) => {
                  const img = isImageName(a.name) || isImageUrl(a.url);
                  return (
                    <div key={i} className="relative glass rounded-lg overflow-hidden group">
                      {img ? (
                        <img src={a.url} alt={a.name} className="h-20 w-20 object-cover" />
                      ) : (
                        <div className="flex items-center gap-2 px-3 py-3 text-xs">
                          <Paperclip className="w-3 h-3" />
                          <span className="truncate max-w-[160px]">{a.name}</span>
                        </div>
                      )}
                      <button
                        onClick={() => setAttachments((p) => p.filter((_, j) => j !== i))}
                        className="absolute top-1 right-1 bg-background/80 hover:bg-background rounded-full p-0.5"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {limitHit && isLimitedModel(model) && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm animate-fade-in-up">
                <span className="text-destructive font-medium">{LIMIT_MESSAGE}</span>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => chooseModel("nexses-fast")}>Use Nexses-Fast</Button>
                  <Button size="sm" asChild className="bg-gradient-primary text-primary-foreground border-0"><Link to="/pricing">View Pricing</Link></Button>
                </div>
              </div>
            )}
            <div className="glass composer-glow rounded-2xl p-2 flex gap-2 items-end">
              <input ref={fileRef} type="file" multiple className="hidden"
                onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
              <Button onClick={() => fileRef.current?.click()} disabled={uploading}
                size="icon" variant="ghost" className="shrink-0 btn-glow-hover" title="Attach (1 KB–50 MB)">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
              </Button>
              <Button onClick={() => (proLocked && !deepSearch ? setUpgradeOpen(true) : setDeepSearch((v) => !v))} size="sm" variant={deepSearch ? "default" : "ghost"}
                className={`shrink-0 gap-1.5 deep-toggle ${deepSearch ? "deep-toggle-on" : ""}`}
                title="Deep Search uses a stronger reasoning model">
                <Telescope className="w-4 h-4" /> Deep Search
              </Button>
              <Select value={model} onValueChange={chooseModel}>
                <SelectTrigger className="w-[132px] h-9 shrink-0 bg-transparent border-border/60 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nexses-fast">Nexses-Fast</SelectItem>
                  <SelectItem value="nexses-pro">{proLocked && <Lock className="w-3 h-3 inline mr-1" />}Nexses-Pro</SelectItem>
                  <SelectItem value="nexses-vision">{proLocked && <Lock className="w-3 h-3 inline mr-1" />}Nexses-Vision</SelectItem>
                </SelectContent>
              </Select>
              <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
                <DialogContent className="glass">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4" /> Upgrade to Pro</DialogTitle>
                    <DialogDescription>Nexses-Pro, Nexses-Vision and Deep Search are for Pro users. Free accounts get Nexses-Fast with 50 messages and 10 images per day.</DialogDescription>
                  </DialogHeader>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setUpgradeOpen(false)}>Maybe later</Button>
                    <Button asChild className="bg-gradient-primary text-primary-foreground border-0"><Link to="/pricing">View Pricing</Link></Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Textarea value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={listening ? "Listening…" : deepSearch ? "Ask deeply…" : "Message Nexses…"} rows={1}
                className="resize-none bg-transparent border-0 focus-visible:ring-0 min-h-[44px] max-h-40" />
              <Button onClick={toggleVoice} size="icon" variant={listening ? "default" : "ghost"}
                className={`shrink-0 btn-glow-hover ${listening ? "bg-destructive text-destructive-foreground animate-pulse" : ""}`}
                title={listening ? "Stop voice input" : "Voice input"}>
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </Button>
              {streaming && (
                <Button onClick={stopGenerating} size="icon" variant="outline" title="Stop generating"
                  className="shrink-0 animate-fade-in-up border-destructive/50 text-destructive hover:bg-destructive/10">
                  <Square className="w-4 h-4 fill-current" />
                </Button>
              )}
              <Button onClick={send} disabled={streaming || (!input.trim() && attachments.length === 0)}
                size="icon" className="bg-gradient-primary text-primary-foreground border-0 shrink-0 btn-glow-hover">
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {deepSearch ? "Deep Search ON · stronger reasoning" : "Drop files anywhere or use the clip icon · 1 KB–50 MB"}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Chat;
