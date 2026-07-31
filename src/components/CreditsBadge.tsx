import { useEffect, useState } from "react";
import { Zap, Clock } from "lucide-react";
import { useCredits } from "@/hooks/useCredits";
import { Link } from "react-router-dom";

const format = (ms: number) => {
  if (ms <= 0) return "00:00:00";
  const s = Math.floor(ms / 1000);
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
};

export const CreditsBadge = () => {
  const { credits, resetAt } = useCredits();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (credits === null) return null;

  const target = resetAt ? new Date(resetAt).getTime() : now;
  const remaining = target - now;
  const low = credits <= 2;

  return (
    <div className="flex items-center gap-2">
      <Link to="/pricing"
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold glass border ${
          low ? "border-destructive/50 text-destructive" : "border-primary/40 text-primary"
        } hover:opacity-90 transition`}
        title="Your daily credits. Click to upgrade.">
        <Zap className="w-3.5 h-3.5" />
        {credits} / 15
      </Link>
      <div className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs text-muted-foreground glass border border-border" title="Time until credits refresh">
        <Clock className="w-3.5 h-3.5" />
        {format(remaining)}
      </div>
    </div>
  );
};
