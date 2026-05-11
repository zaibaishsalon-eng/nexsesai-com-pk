import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Sparkles, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface Msg { id?: string; role: "user" | "assistant"; content: string }

const Chat = () => {
  const { user } = useAuth();
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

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
  };

  const send = async () => {
    const text = input.trim();
    if (!text || streaming || !user) return;
    setInput("");

    let activeConvId = convId;
    if (!activeConvId) {
      const title = text.slice(0, 50);
      const { data, error } = await supabase.from("conversations").insert({ user_id: user.id, title }).select().single();
      if (error) { toast.error("Could not create conversation"); return; }
      activeConvId = data.id;
      setConvId(activeConvId);
    }

    const userMsg: Msg = { role: "user", content: text };
    const newMsgs = [...messages, userMsg];
    setMessages([...newMsgs, { role: "assistant", content: "" }]);
    setStreaming(true);

    await supabase.from("messages").insert({ conversation_id: activeConvId, user_id: user.id, role: "user", content: text });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Please sign in again");
        setStreaming(false);
        setMessages(newMsgs);
        return;
      }
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: newMsgs.map(({ role, content }) => ({ role, content })) }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) toast.error("Rate limit reached. Try again shortly.");
        else if (resp.status === 402) toast.error("AI credits exhausted.");
        else toast.error("Failed to get response");
        setStreaming(false);
        setMessages(newMsgs);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let assembled = "";
      let done = false;
      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const j = line.slice(6).trim();
          if (j === "[DONE]") { done = true; break; }
          try {
            const p = JSON.parse(j);
            const c = p.choices?.[0]?.delta?.content;
            if (c) {
              assembled += c;
              setMessages((prev) => prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assembled } : m));
            }
          } catch { buf = line + "\n" + buf; break; }
        }
      }

      if (assembled) {
        await supabase.from("messages").insert({ conversation_id: activeConvId, user_id: user.id, role: "assistant", content: assembled });
        await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeConvId);
      }
    } catch (e) {
      toast.error("Connection error");
      setMessages(newMsgs);
    } finally {
      setStreaming(false);
    }
  };

  return (
    <AppShell currentConvId={convId} onSelectConv={loadConv} onNewConv={newConv}>
      <div className="h-full flex flex-col">
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 && (
              <div className="text-center py-20 space-y-4 animate-fade-in-up">
                <div className="w-16 h-16 rounded-2xl bg-gradient-primary mx-auto flex items-center justify-center glow animate-pulse-glow">
                  <Sparkles className="w-8 h-8 text-primary-foreground" />
                </div>
                <h2 className="font-display text-3xl font-bold">How can I help today?</h2>
                <p className="text-muted-foreground">Ask anything. I'm Nexses, your AI assistant.</p>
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
                  {m.content || (streaming && i === messages.length - 1 && (
                    <span className="flex gap-1 items-center py-1">
                      <span className="typing-dot" style={{ animationDelay: "0ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "150ms" }} />
                      <span className="typing-dot" style={{ animationDelay: "300ms" }} />
                    </span>
                  ))}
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
          <div className="max-w-3xl mx-auto">
            <div className="glass rounded-2xl p-2 flex gap-2 items-end">
              <Textarea value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder="Message Nexses…" rows={1}
                className="resize-none bg-transparent border-0 focus-visible:ring-0 min-h-[44px] max-h-40" />
              <Button onClick={send} disabled={streaming || !input.trim()}
                size="icon" className="bg-gradient-primary text-primary-foreground border-0 shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">Nexses can make mistakes. Verify important info.</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Chat;
