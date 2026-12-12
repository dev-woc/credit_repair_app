import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
	title: "Page not found · ScoreOS",
};

export default function NotFound() {
	return (
		<div className="min-h-screen flex items-center justify-center p-6">
			<div className="flex max-w-md flex-col items-center gap-4 text-center">
				<span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
					ScoreOS
				</span>
				<p className="text-7xl font-bold tracking-tight" aria-hidden="true">
					404
				</p>
				<h1 className="text-2xl font-semibold">Page not found</h1>
				<p className="text-sm text-muted-foreground">
					The page you&apos;re looking for doesn&apos;t exist or has been moved.
				</p>
				<div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
					<Button asChild>
						<Link href="/">Go home</Link>
					</Button>
					<Button variant="outline" asChild>
						<Link href="/dashboard">Go to dashboard</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
