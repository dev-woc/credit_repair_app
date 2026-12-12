"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center p-6">
			<Card className="w-full max-w-md">
				<CardContent className="flex flex-col items-center gap-4 text-center">
					<AlertTriangle className="size-10 text-destructive" aria-hidden="true" />
					<div className="space-y-2">
						<h1 className="text-xl font-semibold">Something went wrong</h1>
						<p className="text-sm text-muted-foreground">
							We couldn&apos;t load this page. Please try again in a moment.
						</p>
						{error.digest ? (
							<p className="text-xs text-muted-foreground">Error ID: {error.digest}</p>
						) : null}
					</div>
					<div className="flex flex-col gap-3 sm:flex-row">
						<Button onClick={() => reset()}>Try again</Button>
						<Button variant="outline" asChild>
							<Link href="/dashboard">Back to dashboard</Link>
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
