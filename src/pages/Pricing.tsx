import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Check, Sparkles, ArrowRight, Smartphone, Copy } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import jazzcashLogo from "@/assets/jazzcash-logo.png.asset.json";
import easypaisaLogo from "@/assets/easypaisa-logo.png.asset.json";

const PAYMENT_NUMBER = "92 321 4018324";

const tiers = [
  {
    name: "Free",
    monthly: 0,
    yearly: 0,
    tagline: "For curious minds getting started.",
    cta: "Get started",
    features: [
      "50 chat messages / day",
      "10 image generations / day",
      "Standard AI model",
      "Chat history",
    ],
  },
  {
    name: "Pro",
    monthly: 19,
    yearly: 15,
    tagline: "For creators who ship daily.",
    highlight: true,
    cta: "Start Pro trial",
    features: [
      "Unlimited chat messages",
      "500 image generations / mo",
      "Premium AI models",
      "Priority response speed",
      "Advanced styles & controls",
      "Priority support",
    ],
  },
  {
    name: "Studio",
    monthly: 49,
    yearly: 39,
    tagline: "For teams building at scale.",
    cta: "Contact sales",
    features: [
      "Everything in Pro",
      "Unlimited image generations",
      "Team workspaces (up to 10)",
      "Shared chat history",
      "API access",
      "Dedicated success manager",
    ],
  },
];

const compare = [
  { label: "Chat messages", values: ["50 / day", "Unlimited", "Unlimited"] },
  { label: "Image generations", values: ["10 / day", "500 / mo", "Unlimited"] },
  { label: "AI model tier", values: ["Standard", "Premium", "Premium"] },
  { label: "Team workspaces", values: ["—", "—", "Up to 10"] },
  { label: "API access", values: ["—", "—", "Included"] },
  { label: "Support", values: ["Community", "Priority", "Dedicated"] },
];
const PaymentDialog = ({
  planName,
  price,
  highlight,
  cta,
}: {
  planName: string;
  price: number;
  highlight: boolean;
  cta: string;
}) => {
  const [method, setMethod] = useState<"easypaisa" | "jazzcash" | null>(null);

  const copyNumber = () => {
    navigator.clipboard.writeText(PAYMENT_NUMBER.replace(/\s/g, ""));
    toast.success("Number copied to clipboard");
  };

  return (
    <Dialog onOpenChange={(o) => !o && setMethod(null)}>
      <DialogTrigger asChild>
        <Button
          className={`w-full ${highlight ? "bg-gradient-primary text-primary-foreground border-0" : ""}`}
          variant={highlight ? "default" : "outline"}
        >
          {cta}
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            Subscribe to {planName} — ${price}/mo
          </DialogTitle>
          <DialogDescription>
            Choose a payment method to continue.
          </DialogDescription>
        </DialogHeader>

        {!method && (
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => setMethod("easypaisa")}
              className="rounded-xl p-5 flex flex-col items-center gap-2 hover:border-primary border border-border transition bg-white"
            >
              <img
                src={easypaisaLogo.url}
                alt="EasyPaisa"
                className="h-16 w-auto object-contain"
              />
            </button>
            <button
              onClick={() => setMethod("jazzcash")}
              className="rounded-xl p-5 flex flex-col items-center gap-2 hover:border-primary border border-border transition bg-white"
            >
              <img
                src={jazzcashLogo.url}
                alt="JazzCash"
                className="h-16 w-auto object-contain"
              />
            </button>
          </div>
        )}

        {method && (
          <div className="space-y-4 pt-2">
            <div className="glass rounded-xl p-5 space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Smartphone className="w-4 h-4" />
                Send payment via {method === "easypaisa" ? "EasyPaisa" : "JazzCash"} to:
              </div>
              <div className="font-display text-2xl font-bold tracking-wide select-all">
                {PAYMENT_NUMBER}
              </div>
              <Button variant="outline" size="sm" onClick={copyNumber} className="gap-2">
                <Copy className="w-3.5 h-3.5" /> Copy number
              </Button>
            </div>
            <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
              <li>Open your {method === "easypaisa" ? "EasyPaisa" : "JazzCash"} app.</li>
              <li>Send <span className="text-foreground font-medium">${price}</span> (PKR equivalent) to the number above.</li>
              <li>Send your transaction ID to <a className="text-primary underline underline-offset-2" href="mailto:ameer802917@gmail.com">ameer802917@gmail.com</a> — your {planName} subscription will be activated.</li>
            </ol>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setMethod(null)}>
              ← Choose a different method
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};


const Pricing = () => {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <Link to="/" className="flex items-center">
            <Logo className="h-9" />
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <Link to="/#features" className="hover:text-foreground transition">Features</Link>
            <Link to="/#demo" className="hover:text-foreground transition">Demo</Link>
            <Link to="/pricing" className="text-foreground transition">Pricing</Link>
            <Link to="/#faq" className="hover:text-foreground transition">FAQ</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
            <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90 border-0">
              <Link to="/auth?mode=signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-12 container text-center space-y-5">
        <div className="flex justify-center mb-4">
          <Logo className="h-32 md:h-40" />
        </div>
        <div className="text-xs uppercase tracking-widest text-accent">Pricing</div>
        <h1 className="font-display text-5xl md:text-6xl font-bold leading-[1.05]">
          Simple plans.<br /><span className="text-gradient">Infinite possibilities.</span>
        </h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Start free. Upgrade when you're ready. Cancel any time — no friction, no questions.
        </p>

        {/* Billing toggle */}
        <div className="inline-flex items-center gap-1 glass rounded-full p-1 mt-6">
          <button
            onClick={() => setYearly(false)}
            className={`px-4 py-1.5 rounded-full text-sm transition ${!yearly ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setYearly(true)}
            className={`px-4 py-1.5 rounded-full text-sm transition flex items-center gap-2 ${yearly ? "bg-gradient-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            Yearly <span className="text-[10px] bg-accent/20 text-accent px-1.5 py-0.5 rounded-full">-20%</span>
          </button>
        </div>
      </section>

      {/* Tiers */}
      <section className="pb-20 container">
        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {tiers.map((t) => {
            const price = yearly ? t.yearly : t.monthly;
            const Wrapper = t.highlight ? "div" : "div";
            return (
              <Wrapper
                key={t.name}
                className={`${t.highlight ? "gradient-border glow" : "glass rounded-2xl"} p-8 space-y-5 relative`}
              >
                {t.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
                    Most popular
                  </div>
                )}
                <div>
                  <div className={`text-sm ${t.highlight ? "text-primary" : "text-muted-foreground"}`}>{t.name}</div>
                  <div className="font-display text-4xl font-bold mt-2">
                    ${price}
                    <span className="text-base text-muted-foreground font-normal">/mo</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">{t.tagline}</p>
                </div>
                <ul className="space-y-3 text-sm">
                  {t.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className={`w-4 h-4 shrink-0 mt-0.5 ${t.highlight ? "text-primary" : "text-accent"}`} />
                      {f}
                    </li>
                  ))}
                </ul>
                {t.monthly === 0 ? (
                  <Button asChild className="w-full" variant="outline">
                    <Link to="/auth?mode=signup">{t.cta}</Link>
                  </Button>
                ) : (
                  <PaymentDialog
                    planName={t.name}
                    price={price}
                    highlight={!!t.highlight}
                    cta={t.cta}
                  />
                )}
              </Wrapper>
            );
          })}
        </div>
      </section>

      {/* Compare */}
      <section className="pb-24 container max-w-5xl">
        <div className="text-center mb-10 space-y-2">
          <div className="text-xs uppercase tracking-widest text-accent">Compare</div>
          <h2 className="font-display text-3xl md:text-4xl font-bold">Every feature, side by side</h2>
        </div>
        <div className="glass rounded-2xl overflow-hidden">
          <div className="grid grid-cols-4 text-sm">
            <div className="p-4 font-medium text-muted-foreground">Feature</div>
            {tiers.map((t) => (
              <div key={t.name} className={`p-4 font-medium text-center ${t.highlight ? "text-primary" : ""}`}>{t.name}</div>
            ))}
            {compare.map((row, i) => (
              <div key={row.label} className="contents">
                <div className={`p-4 border-t border-border ${i % 2 ? "bg-secondary/20" : ""}`}>{row.label}</div>
                {row.values.map((v, j) => (
                  <div key={j} className={`p-4 border-t border-border text-center ${i % 2 ? "bg-secondary/20" : ""}`}>{v}</div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24 container">
        <div className="gradient-border p-12 md:p-16 text-center space-y-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-primary opacity-10" />
          <div className="relative space-y-5">
            <h2 className="font-display text-3xl md:text-5xl font-bold">Try Nexses free today</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">No credit card required. Upgrade whenever you're ready.</p>
            <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0 glow">
              <Link to="/auth?mode=signup">Start free <ArrowRight className="w-4 h-4 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Pricing;
