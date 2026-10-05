import { Menu } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export const primaryNavigation = [
  { label: "AI Chat", to: "/chat" },
  { label: "Image Generator", to: "/image-generator" },
  { label: "Prompts Library", to: "/prompt-library" },
  { label: "Pricing", to: "/pricing" },
] as const;

export const NavigationLinks = ({ className }: { className?: string }) => (
  <nav aria-label="Primary navigation" className={cn("flex items-center gap-1", className)}>
    {primaryNavigation.map((item) => (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) => cn(
          "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
        )}
      >
        {item.label}
      </NavLink>
    ))}
  </nav>
);

export const MainNavigation = () => (
  <header className="fixed inset-x-0 top-0 z-50 border-b border-border glass-strong">
    <div className="container flex h-24 items-center justify-between gap-4">
      <Link to="/" aria-label="Nexses home" className="flex shrink-0 items-center">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-primary font-display text-lg font-bold text-primary-foreground shadow-glow">N</span>
        <span className="ml-2 font-display text-lg font-semibold text-foreground">Nexses <span className="text-primary">AI</span></span>
      </Link>

      <NavigationLinks className="hidden lg:flex" />

      <div className="hidden items-center gap-2 lg:flex">
        <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
        <Button asChild size="sm" className="border-0 bg-gradient-primary text-primary-foreground hover:opacity-90">
          <Link to="/auth?mode=signup">Get started</Link>
        </Button>
      </div>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="glass lg:hidden" aria-label="Open navigation menu">
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[min(88vw,22rem)] border-border glass-strong">
          <SheetHeader className="text-left">
            <SheetTitle>Navigate Nexses</SheetTitle>
          </SheetHeader>
          <nav aria-label="Mobile navigation" className="mt-8 flex flex-col gap-2">
            {primaryNavigation.map((item) => (
              <SheetClose asChild key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) => cn(
                    "rounded-md border border-transparent px-4 py-3 text-base font-medium transition-colors",
                    isActive ? "border-primary/30 bg-primary/15 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  {item.label}
                </NavLink>
              </SheetClose>
            ))}
          </nav>
          <div className="mt-8 grid gap-3 border-t border-border pt-6">
            <SheetClose asChild><Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button></SheetClose>
            <SheetClose asChild>
              <Button asChild className="border-0 bg-gradient-primary text-primary-foreground">
                <Link to="/auth?mode=signup">Get started</Link>
              </Button>
            </SheetClose>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  </header>
);