import { Link, useLocation, useNavigate } from "react-router-dom";
import { MessageSquare, Image as ImageIcon, Settings, LogOut, Plus, Menu, Wand2, Eraser, Mic, Box, Sparkles, Zap, Droplets, IdCard, Shirt, Video, LibraryBig, ChevronsLeft, ChevronsRight, Search, Pencil, Trash2, Check, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { CreditsBadge } from "@/components/CreditsBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NavigationLinks } from "@/components/MainNavigation";

interface Conv { id: string; title: string; updated_at: string }
interface UsageInfo { plan: string; chat: number; img: number; imgMonth: number }

const FREE_CHAT_LIMIT = 50;
const FREE_IMAGE_LIMIT = 10;
const PRO_IMAGE_MONTHLY = 500;

/** Live usage progress bars, refreshed after every chat message or image generation. */
const UsageBars = () => {
  const { pathname } = useLocation();
  const [usage, setUsage] = useState<UsageInfo | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) { if (alive) setUsage(null); return; }
      const { data } = await supabase
        .from("profiles")
        .select("plan,chat_count,image_count,image_month_count")
        .eq("id", session.user.id)
        .maybeSingle();
      if (alive && data) {
        setUsage({
          plan: data.plan ?? "free",
          chat: data.chat_count ?? 0,
          img: data.image_count ?? 0,
          imgMonth: data.image_month_count ?? 0,
        });
      }
    };
    load();
    window.addEventListener("nexses-usage-updated", load);
    return () => { alive = false; window.removeEventListener("nexses-usage-updated", load); };
  }, [pathname]);

  if (!usage) return null;
  const isFree = usage.plan === "free";
  const bars = isFree
    ? [
        { label: "Messages today", val: usage.chat, max: FREE_CHAT_LIMIT },
        { label: "Images today", val: usage.img, max: FREE_IMAGE_LIMIT },
      ]
    : [{ label: "Images this month", val: usage.imgMonth, max: PRO_IMAGE_MONTHLY }];

  return (
    <div className="px-4 pb-2 space-y-2">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
        {isFree ? "Daily usage" : "Monthly usage"}
      </div>
      {bars.map((b) => {
        const pct = Math.min(100, Math.round((b.val / b.max) * 100));
        const near = pct >= 80;
        return (
          <div key={b.label} className="space-y-1">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{b.label}</span>
              <span className={near ? "text-destructive font-medium" : "font-mono"}>{b.val}/{b.max}</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary/70 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${near ? "bg-destructive" : "bg-gradient-primary"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const AppShell = ({ children, currentConvId, onSelectConv, onNewConv }: {
  children: React.ReactNode;
  currentConvId?: string | null;
  onSelectConv?: (id: string) => void;
  onNewConv?: () => void;
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [search, setSearch] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Conv | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [collapsed, setCollapsed] = useState(() => typeof window !== "undefined" && localStorage.getItem("nexses-sidebar-collapsed") === "1");
  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem("nexses-sidebar-collapsed", c ? "0" : "1"); return !c; });

  useEffect(() => {
    if (pathname.startsWith("/chat")) loadConvs();
  }, [pathname, currentConvId]);

  const loadConvs = async () => {
    const { data } = await supabase.from("conversations").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(50);
    setConvs(data ?? []);
  };

  const startRename = (c: Conv) => { setRenamingId(c.id); setRenameText(c.title); };
  const submitRename = async () => {
    if (!renamingId) return;
    const title = renameText.trim().slice(0, 100);
    if (title) {
      await supabase.from("conversations").update({ title }).eq("id", renamingId);
      setConvs((cs) => cs.map((c) => (c.id === renamingId ? { ...c, title } : c)));
    }
    setRenamingId(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await supabase.from("conversations").delete().eq("id", deleteTarget.id);
    setDeleting(false);
    setConvs((cs) => cs.filter((c) => c.id !== deleteTarget.id));
    if (currentConvId === deleteTarget.id) onNewConv?.();
    setDeleteTarget(null);
  };

  const filteredConvs = convs.filter((c) => c.title.toLowerCase().includes(search.trim().toLowerCase()));

  const signOut = async () => { await supabase.auth.signOut(); navigate("/"); };

  type NavItem = { to: string; label: string; icon: typeof MessageSquare; soon?: boolean };
  const navGroups: { title: string; items: NavItem[] }[] = [
    { title: "Text Tools", items: [
      { to: "/chat", label: "Chat", icon: MessageSquare },
      { to: "/prompt-library", label: "Prompt Library", icon: LibraryBig },
      { to: "/tts", label: "Text to Speech", icon: Mic },
    ]},
    { title: "Image & Video Tools", items: [
      { to: "/image-generator", label: "Image Generator", icon: Sparkles },
      { to: "/video", label: "AI Video Generator", icon: Video },
      { to: "/id-photo", label: "AI ID Photo Maker", icon: IdCard },
      { to: "/virtual-tryon", label: "Virtual Try-On Clothes", icon: Shirt },
      { to: "/restore-photo", label: "Restore Old Photo", icon: Sparkles },
      { to: "/background", label: "AI Background Changer", icon: Wand2 },
      { to: "/object-remover", label: "AI Object Remover", icon: Eraser },
      { to: "/enhance-photo", label: "Enhance Photo", icon: Zap },
      { to: "/photo-compress", label: "Photo Compress", icon: ImageIcon },
      { to: "/watermark-remover", label: "Watermark Remover", icon: Droplets },
      { to: "/3d-model", label: "AI 3D Model", icon: Box, soon: true },
      { to: "/images", label: "Images", icon: ImageIcon },
    ]},
    { title: "Account", items: [
      { to: "/settings", label: "Settings", icon: Settings },
    ]},
  ];

  const Sidebar = (
    <aside className="w-72 shrink-0 h-full glass-strong border-r border-border flex flex-col">
      <Link to="/" className="p-5 flex items-center justify-center border-b border-border">
        <Logo className="h-14" />
      </Link>

      <nav className="p-3 space-y-1 overflow-y-auto min-h-0">
        <TooltipProvider delayDuration={150}>
        {navGroups.map((g) => (
          <div key={g.title} className="mb-3">
            <div className="px-3 pt-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">{g.title}</div>
            <div className="space-y-1">
              {g.items.map((it) => {
                const active = pathname.startsWith(it.to);
                if (it.soon) return (
                  <Tooltip key={it.to}>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground/50 cursor-not-allowed select-none">
                        <it.icon className="w-4 h-4 shrink-0" />{it.label}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right" className="soon-badge">Coming Soon in v2</TooltipContent>
                  </Tooltip>
                );
                return (
                  <Link key={it.to} to={it.to}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      active ? "nav-active" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50 hover:translate-x-1"
                    }`}>
                    <it.icon className={`w-4 h-4 shrink-0 transition-colors duration-300 ${active ? "text-accent" : "group-hover:text-accent"}`} />{it.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        </TooltipProvider>
      </nav>

      <UsageBars />

      {pathname.startsWith("/chat") && (
        <>
          <div className="px-3 pb-2">
            <Button onClick={onNewConv} variant="outline" className="w-full justify-start gap-2 bg-gradient-primary text-primary-foreground border-0 hover:opacity-90">
              <Plus className="w-4 h-4" /> New chat
            </Button>
          </div>
          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search chats…"
                className="h-8 pl-8 text-xs bg-secondary/50" />
            </div>
          </div>
          <ScrollArea className="flex-1 px-3 py-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground px-2 mb-2">History</div>
            <div className="space-y-1">
              {filteredConvs.map((c) => (
                <div key={c.id} className="group/conv relative flex items-center rounded-lg transition-colors duration-300 hover:bg-secondary/40">
                  {renamingId === c.id ? (
                    <div className="flex items-center gap-1 w-full px-2 py-1">
                      <Input value={renameText} autoFocus maxLength={100}
                        onChange={(e) => setRenameText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitRename();
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        className="h-7 text-sm bg-background" />
                      <Button size="icon" variant="ghost" className="w-6 h-6 shrink-0" onClick={submitRename} title="Save name"><Check className="w-3.5 h-3.5 text-accent" /></Button>
                      <Button size="icon" variant="ghost" className="w-6 h-6 shrink-0" onClick={() => setRenamingId(null)} title="Cancel"><X className="w-3.5 h-3.5" /></Button>
                    </div>
                  ) : (
                    <>
                      <button onClick={() => onSelectConv?.(c.id)}
                        className={`flex-1 min-w-0 text-left px-3 py-2 rounded-lg text-sm truncate transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          currentConvId === c.id ? "bg-secondary text-foreground shadow-[0_0_12px_hsl(var(--primary)/0.2)]" : "text-muted-foreground hover:text-foreground"
                        }`}>
                        {c.title}
                      </button>
                      <div className="flex items-center pr-1 opacity-0 group-hover/conv:opacity-100 transition-opacity duration-200">
                        <button onClick={(e) => { e.stopPropagation(); startRename(c); }} title="Rename chat"
                          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/70">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); setDeleteTarget(c); }} title="Delete chat"
                          className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {filteredConvs.length === 0 && (
                <p className="text-xs text-muted-foreground px-2">{convs.length === 0 ? "No conversations yet" : "No chats match your search"}</p>
              )}
            </div>
          </ScrollArea>
        </>
      )}

      <div className="p-3 border-t border-border mt-auto space-y-1">
        <Button onClick={toggleCollapsed} variant="ghost" className="hidden md:flex w-full justify-start gap-2 text-muted-foreground transition-all duration-300">
          <ChevronsLeft className="w-4 h-4" /> Collapse sidebar
        </Button>
        <Button onClick={signOut} variant="ghost" className="w-full justify-start gap-2 text-muted-foreground">
          <LogOut className="w-4 h-4" /> Sign out
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <div className={`hidden md:flex overflow-hidden transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${collapsed ? "w-0" : "w-72"}`}>{Sidebar}</div>
      {collapsed && (
        <Button onClick={toggleCollapsed} size="icon" variant="outline" title="Expand sidebar"
          className="hidden md:flex fixed bottom-4 left-4 z-50 glass btn-glow-hover">
          <ChevronsRight className="w-4 h-4" />
        </Button>
      )}
      <div className="md:hidden absolute top-3 left-3 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="glass"><Menu className="w-4 h-4" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72">{Sidebar}</SheetContent>
        </Sheet>
      </div>
      <main className="flex-1 overflow-hidden flex flex-col">
        <header className="h-14 shrink-0 border-b border-border glass flex items-center justify-between pl-16 pr-4 md:px-6 gap-3">
          <NavigationLinks className="hidden lg:flex" />
          <div className="hidden lg:block" />
          <CreditsBadge />
        </header>
        <div className="flex-1 overflow-hidden">{children}</div>
      </main>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="glass">
          <DialogHeader>
            <DialogTitle>Delete this chat?</DialogTitle>
            <DialogDescription className="break-all">
              "{deleteTarget?.title}" and all of its messages will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button onClick={confirmDelete} disabled={deleting} variant="destructive">
              {deleting ? "Deleting…" : "Delete chat"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
