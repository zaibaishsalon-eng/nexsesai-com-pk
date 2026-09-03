import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const VISIBLE_MS = 5000;
const FADE_MS = 800;

type SplashContextValue = {
  showSplash: () => void;
};

const SplashContext = createContext<SplashContextValue | null>(null);

export const SplashProvider = ({ children }: { children: ReactNode }) => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const timers = useRef<{ visible?: ReturnType<typeof setTimeout>; fade?: ReturnType<typeof setTimeout> }>({});

  const start = useCallback(() => {
    if (timers.current.visible) clearTimeout(timers.current.visible);
    if (timers.current.fade) clearTimeout(timers.current.fade);

    setFading(false);
    setVisible(true);

    timers.current.visible = setTimeout(() => {
      setFading(true);
      timers.current.fade = setTimeout(() => setVisible(false), FADE_MS);
    }, VISIBLE_MS);
  }, []);

  const value = useMemo(() => ({ showSplash: start }), [start]);

  useEffect(() => {
    start();
    return () => {
      if (timers.current.visible) clearTimeout(timers.current.visible);
      if (timers.current.fade) clearTimeout(timers.current.fade);
    };
  }, [start]);

  return (
    <SplashContext.Provider value={value}>
      {visible && <SplashOverlay fading={fading} />}
      {children}
    </SplashContext.Provider>
  );
};

export const useSplash = () => {
  const ctx = useContext(SplashContext);
  if (!ctx) throw new Error("useSplash must be used within SplashProvider");
  return ctx;
};

const SplashOverlay = ({ fading }: { fading: boolean }) => (
  <div
    aria-hidden="true"
    className={cn(
      "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95 backdrop-blur-md transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
      fading ? "opacity-0 pointer-events-none" : "opacity-100"
    )}
  >
    <div className="flex flex-col items-center gap-8">
      {/* Logo mark */}
      <div className="relative w-20 h-20 md:w-24 md:h-24 animate-scale-in">
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary to-accent opacity-30 blur-2xl animate-pulse-slow" />
        <div className="relative w-full h-full rounded-2xl glass flex items-center justify-center border border-primary/20 glow animate-pulse-slow">
          <span className="text-3xl md:text-4xl font-display font-bold text-gradient select-none">N</span>
        </div>
      </div>

      {/* Brand text */}
      <div className="text-center space-y-2">
        <h1
          className="text-3xl md:text-5xl font-display font-bold tracking-tight text-gradient animate-fade-in-up select-none"
          style={{ animationDelay: "0.2s" }}
        >
          Nexses AI
        </h1>
        <p
          className="text-[10px] md:text-xs text-muted-foreground tracking-[0.25em] uppercase animate-fade-in-up select-none"
          style={{ animationDelay: "0.4s" }}
        >
          Next Gen Intelligence
        </p>
      </div>
    </div>
  </div>
);
