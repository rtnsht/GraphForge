import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "./ui/button";
import { Github, Sparkles } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/40 bg-background/70 backdrop-blur-xl">
      <div className="container flex h-14 items-center gap-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="relative">
            <div className="absolute inset-0 rounded-md bg-gradient-to-br from-violet-500 to-cyan-500 blur-md opacity-60" />
            <div className="relative flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-500">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
          </div>
          <span className="text-sm font-semibold tracking-tight">
            Graph<span className="text-gradient">Forge</span>
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 text-sm">
          <Link
            href="/#examples"
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            Examples
          </Link>
          <Link
            href="/#parsers"
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            Parsers
          </Link>
          <Link
            href="/docs"
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            Docs
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link
              href="https://github.com/rtnsht/graphforge"
              target="_blank"
              aria-label="GitHub"
            >
              <Github className="h-4 w-4" />
            </Link>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
