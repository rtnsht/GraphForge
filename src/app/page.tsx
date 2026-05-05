import { SiteHeader } from "@/components/site-header";
import { InputPanel } from "@/components/home/input-panel";
import { ExampleGallery } from "@/components/home/example-gallery";
import { Workspace } from "@/components/home/workspace";
import { Sparkles, ShieldCheck, Layers, Brain, Network, Github } from "lucide-react";

export default function HomePage() {
  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="pointer-events-none absolute inset-0 -z-10 gradient-mesh opacity-70" />
      <SiteHeader />

      <main className="flex-1 container py-12 md:py-20 flex flex-col gap-20">
        {/* Hero */}
        <section className="flex flex-col items-center text-center gap-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/50 px-3 py-1 text-xs">
            <Sparkles className="h-3 w-3 text-primary" />
            <span className="text-muted-foreground">
              Universal interactive graphs — for any structured data
            </span>
          </div>
          <h1 className="max-w-4xl text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05]">
            Turn any graph into{" "}
            <span className="text-gradient">visual intuition</span>.
          </h1>
          <p className="max-w-2xl text-base md:text-lg text-muted-foreground leading-relaxed">
            Paste a Hugging Face model, a Mermaid diagram, a JSON graph, a Graphviz file,
            a <code className="text-foreground rounded bg-muted px-1.5 py-0.5 text-sm font-mono">requirements.txt</code>,
            or upload anything — GraphForge renders it as a zoomable, pannable React Flow graph
            with adjustable detail.
          </p>
          <div className="w-full max-w-3xl mt-4">
            <InputPanel />
          </div>
          <div className="flex flex-wrap justify-center items-center gap-4 text-xs text-muted-foreground mt-2">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> No remote code
            </span>
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-violet-500" /> 4 levels of detail
            </span>
            <span className="inline-flex items-center gap-1">
              <Network className="h-3.5 w-3.5 text-cyan-500" /> Side-by-side compare
            </span>
            <span className="inline-flex items-center gap-1">
              <Brain className="h-3.5 w-3.5 text-fuchsia-500" /> Special-cased Llama, Gemma, Qwen, CLIP, ViT
            </span>
          </div>
        </section>

        {/* Workspace */}
        <Workspace />

        {/* Examples */}
        <section id="examples" className="flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-2">
            <h2 className="text-2xl md:text-3xl font-semibold">Try an example</h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              From transformer architectures to agent workflows and infrastructure topologies.
              Click any card to load it instantly into the workspace.
            </p>
          </div>
          <ExampleGallery />
        </section>

        {/* Parsers */}
        <section id="parsers" className="flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-2">
            <h2 className="text-2xl md:text-3xl font-semibold">Pluggable parser engine</h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Each format is handled by a small, sandboxed adapter that returns a normalized
              graph. Add your own in a single file — no fork required.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { name: "Hugging Face", desc: "config.json → architecture (no weights, no remote code)" },
              { name: "JSON Graph", desc: "{ nodes, edges } with badges, kinds and metadata" },
              { name: "Mermaid", desc: "flowchart TD/LR with shapes & edge labels" },
              { name: "Graphviz DOT", desc: "digraph & graph syntax (subset)" },
              { name: "Cytoscape", desc: "elements format (nodes & edges)" },
              { name: "GraphML", desc: "Standard XML graph format" },
              { name: "Code", desc: "Python imports, package.json, requirements.txt" },
              { name: "GitHub", desc: "Pull any of the above directly from a GitHub URL" },
              { name: "Bring your own", desc: "Implement the ParserAdapter interface" },
            ].map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-border/60 bg-card/50 p-4 hover:border-primary/40 transition-colors"
              >
                <h3 className="text-sm font-semibold mb-1">{p.name}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 mt-12">
        <div className="container py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Built with Next.js, React Flow & Tailwind. © {new Date().getFullYear()} GraphForge.
          </span>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com/rtnsht/graphforge"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Github className="h-3.5 w-3.5" /> Source
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
