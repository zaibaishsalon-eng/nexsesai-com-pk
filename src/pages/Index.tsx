import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, MessageSquare, Image as ImageIcon, Zap, Shield, Globe, Check, Twitter, Github, Linkedin, ArrowRight } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import orb from "@/assets/nexses-orb.png";
import { useEffect, useState } from "react";

const features = [
  { icon: MessageSquare, title: "Conversational AI", desc: "Chat naturally with Nexses. Context-aware, fast, and thoughtful answers." },
  { icon: ImageIcon, title: "Image Generation", desc: "Turn prompts into stunning visuals with multiple style presets." },
  { icon: Zap, title: "Real-time Streaming", desc: "Watch responses appear word-by-word. No waiting, no buffering." },
  { icon: Shield, title: "Private & Secure", desc: "Your conversations are encrypted and only ever visible to you." },
  { icon: Globe, title: "Multilingual", desc: "Speak any language. Nexses understands and responds in kind." },
  { icon: Sparkles, title: "Always Improving", desc: "Powered by the latest models, updated continuously." },
];

const testimonials = [
  { quote: "Nexses is the cleanest AI tool I've ever used. The image generator is unreal.", name: "Aria Chen", role: "Product Designer" },
  { quote: "I cancelled three other AI subscriptions. Nexses does it all.", name: "Marcus Webb", role: "Indie Developer" },
  { quote: "The interface feels like the future. Genuinely delightful to use daily.", name: "Lena Park", role: "Creative Director" },
];

const faqs = [
  { q: "Is Nexses free to try?", a: "Yes — the Free plan gives you daily messages and a handful of image generations. Upgrade anytime." },
  { q: "Which AI models power Nexses?", a: "Nexses uses state-of-the-art frontier models, balancing speed and intelligence behind one elegant interface." },
  { q: "Can I use my own data?", a: "Pro users can upload context and reference past conversations. We never train models on your data." },
  { q: "How do I cancel?", a: "Cancel any time from your settings. No questions, no friction." },
];

const TypingDemo = () => {
  const messages = [
    { role: "user", text: "What can you help me build today?" },
    { role: "ai", text: "Anything you can imagine — apps, art, ideas. Try asking me to design a landing page or generate an image." },
  ];
  const [shown, setShown] = useState("");
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= messages.length) return;
    const target = messages[step].text;
    let i = 0;
    setShown("");
    const id = setInterval(() => {
      i++;
      setShown(target.slice(0, i));
      if (i >= target.length) {
        clearInterval(id);
        setTimeout(() => setStep((s) => (s + 1) % (messages.length + 1)), 1800);
      }
    }, 25);
    return () => clearInterval(id);
  }, [step]);

  return (
    <div className="glass rounded-2xl p-5 max-w-md w-full space-y-3 animate-fade-in-up">
      {messages.slice(0, step).map((m, i) => (
        <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`px-4 py-2.5 rounded-2xl text-sm max-w-[85%] ${
            m.role === "user" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
          }`}>{m.text}</div>
        </div>
      ))}
      {step < messages.length && (
        <div className={`flex ${messages[step].role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`px-4 py-2.5 rounded-2xl text-sm max-w-[85%] ${
            messages[step].role === "user" ? "bg-gradient-primary text-primary-foreground" : "bg-secondary text-foreground"
          }`}>
            {shown}<span className="inline-block w-1.5 h-4 bg-current ml-0.5 animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
};

const Index = () => {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-primary glow flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-gradient">Nexses</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition">Features</a>
            <a href="#demo" className="hover:text-foreground transition">Demo</a>
            <Link to="/pricing" className="hover:text-foreground transition">Pricing</Link>
            <a href="#faq" className="hover:text-foreground transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
            <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground hover:opacity-90 border-0"><Link to="/auth?mode=signup">Get started</Link></Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 container relative">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 text-xs">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="text-muted-foreground">New: AI image generation v2</span>
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-bold leading-[1.05]">
              Your AI,<br /><span className="text-gradient">reimagined.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl">
              Nexses is a futuristic AI workspace for chatting, creating, and exploring ideas. One interface, infinite possibilities.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground hover:opacity-90 border-0 glow">
                <Link to="/auth?mode=signup">Start chatting <ArrowRight className="w-4 h-4 ml-1" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="glass"><a href="#demo">See it live</a></Button>
            </div>
            <div className="flex items-center gap-6 pt-4 text-xs text-muted-foreground">
              <div>⭐ 4.9 / 5 user rating</div>
              <div>50,000+ creators</div>
            </div>
          </div>
          <div className="relative flex justify-center items-center h-[360px] md:h-[520px]">
            {/* Glowing Aura */}
            <div className="aura-wrap">
              <div className="aura-orb" />
              <div className="aura-ring aura-ring-1" />
              <div className="aura-ring aura-ring-2" />
              <div className="aura-ring aura-ring-3" />
              <div className="aura-glow" />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 container">
        <div className="text-center mb-16 space-y-3">
          <div className="text-xs uppercase tracking-widest text-accent">Features</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold">Built for the way you think</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">Every detail engineered for speed, focus, and beauty.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <div key={f.title} className="gradient-border p-6 hover:scale-[1.02] transition-transform duration-500 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="w-11 h-11 rounded-xl bg-primary/15 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-display font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="py-24 container">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <div className="text-xs uppercase tracking-widest text-accent">Live Demo</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold">Talk to Nexses.<br />Watch it think.</h2>
            <p className="text-muted-foreground">Streaming responses, markdown rendering, conversation memory. The chat experience you've been waiting for.</p>
            <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0">
              <Link to="/auth?mode=signup">Try the full chat</Link>
            </Button>
          </div>
          <div className="flex justify-center"><TypingDemo /></div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 container">
        <div className="text-center mb-16 space-y-3">
          <div className="text-xs uppercase tracking-widest text-accent">Pricing</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold">Simple. Honest. Powerful.</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="glass rounded-2xl p-8 space-y-5">
            <div>
              <div className="text-sm text-muted-foreground">Free</div>
              <div className="font-display text-4xl font-bold mt-2">$0<span className="text-base text-muted-foreground font-normal">/mo</span></div>
            </div>
            <ul className="space-y-3 text-sm">
              {["50 chat messages / day", "10 image generations / day", "Standard AI model", "Chat history"].map((t) => (
                <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />{t}</li>
              ))}
            </ul>
            <Button asChild variant="outline" className="w-full"><Link to="/auth?mode=signup">Get started</Link></Button>
          </div>
          <div className="gradient-border p-8 space-y-5 relative glow">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">Most popular</div>
            <div>
              <div className="text-sm text-primary">Pro</div>
              <div className="font-display text-4xl font-bold mt-2">$19<span className="text-base text-muted-foreground font-normal">/mo</span></div>
            </div>
            <ul className="space-y-3 text-sm">
              {["Unlimited chat messages", "500 image generations / mo", "Premium AI models", "Priority response speed", "Advanced styles & controls", "Priority support"].map((t) => (
                <li key={t} className="flex gap-2"><Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />{t}</li>
              ))}
            </ul>
            <Button asChild className="w-full bg-gradient-primary text-primary-foreground border-0"><Link to="/auth?mode=signup">Start Pro trial</Link></Button>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 container">
        <div className="text-center mb-16 space-y-3">
          <div className="text-xs uppercase tracking-widest text-accent">Loved by creators</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold">What people say</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <div key={t.name} className="glass rounded-2xl p-6 space-y-4">
              <p className="text-sm leading-relaxed">"{t.quote}"</p>
              <div>
                <div className="font-medium text-sm">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-24 container max-w-3xl">
        <div className="text-center mb-12 space-y-3">
          <div className="text-xs uppercase tracking-widest text-accent">FAQ</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold">Questions?</h2>
        </div>
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`f-${i}`} className="glass rounded-xl border-0 px-5">
              <AccordionTrigger className="text-left hover:no-underline">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="py-24 container">
        <div className="gradient-border p-12 md:p-20 text-center space-y-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-primary opacity-10" />
          <div className="relative space-y-6">
            <h2 className="font-display text-4xl md:text-6xl font-bold">Ready to meet <span className="text-gradient">Nexses</span>?</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Join thousands of creators using Nexses to build, chat, and create faster than ever.</p>
            <Button asChild size="lg" className="bg-gradient-primary text-primary-foreground border-0 glow">
              <Link to="/auth?mode=signup">Get started free <ArrowRight className="w-4 h-4 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Floating Update Button */}
      <Dialog>
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="outline"
            className="fixed bottom-5 left-5 z-50 glass border-accent/40 text-accent hover:text-accent rounded-full shadow-lg"
          >
            <Sparkles className="w-4 h-4 mr-1.5" /> Update
          </Button>
        </DialogTrigger>
        <DialogContent className="glass max-w-lg">
          <DialogHeader>
            <DialogTitle className="sr-only">Next update</DialogTitle>
          </DialogHeader>
          <div className="py-10 text-center">
            <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">Coming soon</div>
            <div
              className="font-display text-5xl md:text-6xl font-extrabold leading-tight"
              style={{
                backgroundImage: "linear-gradient(135deg, #f7d774 0%, #e6b325 35%, #fff2a8 55%, #b8860b 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                textShadow: "0 0 30px rgba(230,179,37,0.35)",
              }}
            >
              NEXT UPDATE<br />17 MAY
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Credit Button */}
      <Dialog>
        <DialogTrigger asChild>
          <Button
            size="sm"
            className="fixed bottom-5 right-5 z-50 bg-gradient-primary text-primary-foreground border-0 glow rounded-full shadow-lg"
          >
            <Sparkles className="w-4 h-4 mr-1.5" /> Credits
          </Button>
        </DialogTrigger>
        <DialogContent className="glass max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-gradient">Credits</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm pt-2">
            <div>
              <div className="text-xs uppercase tracking-widest text-accent mb-1">Website Creator</div>
              <div className="font-medium text-base">Ameer Ali Sajid</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-accent mb-1">Created</div>
              <div className="font-medium">8 May 2026</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-widest text-accent mb-1">Co-Powered By</div>
              <div className="font-medium">Sajid Ali</div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-gradient">Nexses</span>
            <span className="text-xs text-muted-foreground ml-2">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-5 text-muted-foreground">
            <a href="#" aria-label="Twitter" className="hover:text-foreground transition"><Twitter className="w-4 h-4" /></a>
            <a href="#" aria-label="GitHub" className="hover:text-foreground transition"><Github className="w-4 h-4" /></a>
            <a href="#" aria-label="LinkedIn" className="hover:text-foreground transition"><Linkedin className="w-4 h-4" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
