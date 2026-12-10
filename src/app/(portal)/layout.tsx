import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.9),_rgba(229,231,235,0.65)_28%,_rgba(243,244,246,1)_100%)] text-foreground">
			<div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.5),rgba(255,255,255,0))]" />
			<div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-4 sm:px-6 lg:px-8">
				<header className="flex items-center justify-between border-b border-border/60 pb-4">
					<div>
						<p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
							Client portal
						</p>
						<h1 className="text-lg font-semibold">Secure case workspace</h1>
					</div>
					<Button asChild variant="outline" size="sm">
						<Link href="/">Back to home</Link>
					</Button>
				</header>
				<main className="flex-1 py-6">{children}</main>
			</div>
		</div>
	);
}
