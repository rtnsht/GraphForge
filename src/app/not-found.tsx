import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-6">
        <div className="text-6xl font-bold text-gradient">404</div>
        <h1 className="text-xl font-semibold">Graph not found</h1>
        <p className="text-sm text-muted-foreground max-w-md">
          This share link may have expired, or the path doesn&apos;t correspond to a known
          Hugging Face model.
        </p>
        <Button asChild variant="gradient">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
