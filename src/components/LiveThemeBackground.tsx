import { useEffect, useRef } from "react";
import { isLiveTheme, type ThemeId } from "@/lib/themes";

export function LiveThemeBackground({ theme }: { theme: ThemeId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !isLiveTheme(theme)) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, elapsed = 0;
    let colors: string[] = [];
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const style = getComputedStyle(document.documentElement);
      colors = ["--live-one", "--live-two", "--live-three"].map((key) => `hsl(${style.getPropertyValue(key).trim()})`);
    };
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (theme === "watch-dogs") {
        ctx.font = "13px monospace";
        const columns = Math.min(Math.ceil(width / 36), 60);
        for (let c = 0; c < columns; c++) {
          const y = ((elapsed * (24 + c % 7 * 5) + c * 113) % (height + 260)) - 100;
          for (let tail = 0; tail < 12; tail++) {
            ctx.globalAlpha = (1 - tail / 12) * 0.32;
            ctx.fillStyle = colors[0];
            const glyph = "01アイウエオカキクケコ"[(c * 7 + tail * 3 + Math.floor(elapsed * 2)) % 12];
            ctx.fillText(glyph, c * 36 + 12, y - tail * 18);
          }
        }
      } else if (theme === "cyber-hacker") {
        const offset = (elapsed * 7) % 64;
        ctx.lineWidth = 0.7; ctx.globalAlpha = 0.12; ctx.strokeStyle = colors[0];
        ctx.beginPath();
        for (let x = -64; x < width + 64; x += 64) { ctx.moveTo(x + offset, 0); ctx.lineTo(x + offset, height); }
        for (let y = -64; y < height + 64; y += 64) { ctx.moveTo(0, y + offset); ctx.lineTo(width, y + offset); }
        ctx.stroke();
        const scan = (elapsed * 35) % (height + 180) - 90;
        const gradient = ctx.createLinearGradient(0, scan - 70, 0, scan + 70);
        gradient.addColorStop(0, "transparent"); gradient.addColorStop(0.5, colors[1]); gradient.addColorStop(1, "transparent");
        ctx.globalAlpha = 0.07; ctx.fillStyle = gradient; ctx.fillRect(0, scan - 70, width, 140);
      } else if (theme === "space-nebula") {
        for (let i = 0; i < 100; i++) {
          const x = ((i * 137.51 + elapsed * (1 + i % 3)) % width);
          const y = ((i * 79.73 + Math.sin(elapsed * 0.06 + i) * 12) % height + height) % height;
          ctx.globalAlpha = 0.15 + (Math.sin(elapsed * 0.4 + i) + 1) * 0.12;
          ctx.fillStyle = colors[i % 3]; ctx.beginPath(); ctx.arc(x, y, i % 8 === 0 ? 1.6 : 0.8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        for (let wave = 0; wave < 7; wave++) {
          ctx.globalAlpha = 0.12; ctx.strokeStyle = colors[wave % 3]; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let x = 0; x <= width + 12; x += 12) {
            const y = height * 0.55 + Math.sin(x / 220 + elapsed * 0.13 + wave * 0.4) * 100 + Math.cos(x / 400 - elapsed * 0.08) * 55 + wave * 22;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    const tick = (now: number) => {
      if (now - last >= 1000 / 24) {
        elapsed += last ? Math.min((now - last) / 1000, 0.1) : 0;
        last = now; draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      cancelAnimationFrame(frame); last = 0;
      resize(); draw();
      if (!document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
    };
    start();
    window.addEventListener("resize", start);
    document.addEventListener("visibilitychange", start);
    reduced.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", start);
      document.removeEventListener("visibilitychange", start);
      reduced.removeEventListener("change", start);
    };
  }, [theme]);
  return isLiveTheme(theme) ? <canvas ref={ref} className="live-theme-background" aria-hidden="true" /> : null;
}