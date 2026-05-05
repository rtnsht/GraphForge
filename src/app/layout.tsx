import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "GraphForge — Universal Interactive Graph Visualizer",
  description:
    "Turn any structured data into a beautiful, interactive, zoomable graph. Hugging Face models, Mermaid, DOT, JSON, GraphML, Cytoscape, code dependencies — instantly.",
  keywords: [
    "graph visualizer",
    "huggingface model viewer",
    "mermaid",
    "react flow",
    "knowledge graph",
    "agent workflow",
    "graphforge",
  ],
  openGraph: {
    title: "GraphForge — Universal Interactive Graph Visualizer",
    description:
      "Beautiful interactive graphs for HF models, Mermaid, DOT, JSON, code & more.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased scrollbar-thin">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <TooltipProvider delayDuration={150}>
            {children}
            <Toaster
              richColors
              theme="system"
              position="bottom-right"
              toastOptions={{ className: "rounded-lg" }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
