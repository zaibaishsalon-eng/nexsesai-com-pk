import { Link, useLocation, useNavigate } from "react-router-dom";
import { MessageSquare, Image as ImageIcon, Settings, LogOut, Plus, Menu, Wand2, Eraser, Mic, Box, Sparkles, Zap, Droplets, IdCard, Shirt, Video, LibraryBig } from "lucide-react";
import { Logo } from "@/components/Logo";
import { CreditsBadge } from "@/components/CreditsBadge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { NavigationLinks } from "@/components/MainNavigation";

interface Conv { id: string; title: string; updated_at: string }

export const AppShell = ({ children, currentConvId, onSelectConv, onNewConv }: {
  children: React.ReactNode;
  currentConvId?: string | null;
  onSelectConv?: (id: string) => void;
  onNewConv?: () => void;
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [convs, setConvs] = useState<Conv[]>([]);

  useEffect(() => {
    if (pathname.startsWith("/chat")) loadConvs();
  }, [pathname, currentConvId]);

  const loadConvs = async () => {
    const { data } = await supabase.from("conversations").select("id,title,updated_at").order("updated_at", { ascending: false }).limit(50);
    setConvs(data ?? []);
  };

  const signOut = async () => { await supabase.auth.signOut(); navigate("/"); };

  const navItems = [
    { to: "/chat", label: "Chat", icon: MessageSquare },
    { to: "/video", label: "AI Video Generator", icon: Video },
    { to: "/image-generator", label: "Image Generator", icon: Sparkles },
    { to: "/prompt-library", label: "Prompt Library", icon: LibraryBig },
    { to: "/id-photo", label: "AI ID Photo Maker", icon: IdCard },
    { to: "/virtual-tryon", label: "Virtual Try-On Clothes", icon: Shirt },
    { to: "/restore-photo", label: "Restore Old Photo", icon: Sparkles },
    { to: "/background", label: "AI Background Changer", icon: Wand2 },
    { to: "/object-remover", label: "AI Object Remover", icon: Eraser },
    { to: "/enhance-photo", label: "Enhance Photo", icon: Zap },
    { to: "/tts", label: "Text to Speech", icon: Mic },
    { to: "/watermark-remover", label: "Watermark Remover", icon: Droplets },
    { to: "/3d-model", label: "AI 3D Model", icon: Box },
    { to: "/images", label: "Images", icon: ImageIcon },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  const Sidebar = (
    <aside className="w-72 h-full glass-strong border-r border-border flex flex-col">
      <Link to="/" className="p-5 flex items-center justify-center border-b border-border">
        <Logo className="h-14" />
      </Link>

      <nav className="p-3 space-y-1 overflow-y-auto min-h-0">
          {navItems.map((it) => {
          const active = pathname.startsWith(it.to);
          return (
            <Link key={it.to} to={it.to}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                active ? "nav-active" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50 hover:translate-x-1"
              }`}>
              <it.icon className={`w-4 h-4 shrink-0 transition-colors duration-300 ${active ? "text-accent" : "group-hover:text-accent"}`} />{it.label}
            </Link>
          );
        })}
      </nav>

      {pathname.startsWith("/chat") && (
        <>
          <div className="px-3">
            <Button onClick={onNewConv} variant="outline" className="w-full justify-start gap-2 bg-gradient-primary text-primary-foreground border-0 hover:opacity-90">
              <Plus className="w-4 h-4" /> New chat
            </Button>
          </div>
          <ScrollArea className="flex-1 px-3 py-3">
            <div className="text-xs uppercase tracking-wider text-muted-foreground px-2 mb-2">History</div>
            <div className="space-y-1">
              {convs.map((c) => (
                <button key={c.id} onClick={() => onSelectConv?.(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    currentConvId === c.id ? "bg-secondary text-foreground shadow-[0_0_12px_hsl(var(--primary)/0.2)]" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground hover:translate-x-0.5"
                  }`}>
                  {c.title}
                </button>
              ))}
              {convs.length === 0 && <p className="text-xs text-muted-foreground px-2">No conversations yet</p>}
            </div>
          </ScrollArea>
        </>
      )}

      <div className="p-3 border-t border-border mt-auto">
        <Button onClick={signOut} variant="ghost" className="w-full justify-start gap-2 text-muted-foreground">
          <LogOut className="w-4 h-4" /> Sign out
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <div className="hidden md:flex">{Sidebar}</div>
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
    </div>
  );
};
