"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import "./globals.css";

export default function GlobalError({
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
		<html lang="en">
			<body className="antialiased">
				<div className="flex min-h-screen items-center justify-center p-6">
					<div className="flex max-w-md flex-col items-center gap-4 text-center">
						<span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
							ScoreOS
						</span>
						<h1 className="text-2xl font-semibold">Something went wrong</h1>
						<p className="text-sm text-muted-foreground">
							An unexpected error occurred. Please try again.
						</p>
						{error.digest ? (
							<p className="text-xs text-muted-foreground">Error ID: {error.digest}</p>
						) : null}
						<div className="flex flex-col items-center gap-3 sm:flex-row">
							<Button onClick={() => reset()}>Try again</Button>
							{/* Plain <a>: the client router may be unusable here. */}
							<a href="/" className="text-sm font-medium underline underline-offset-4">
								Go home
							</a>
						</div>
					</div>
				</div>
			</body>
		</html>
	);
}
