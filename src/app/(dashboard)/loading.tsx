import { Card, CardContent, CardHeader } from "@/components/ui/card";

function Bar({ className }: { className: string }) {
	return <div className={`animate-pulse rounded-md bg-muted ${className}`} />;
}

export default function DashboardLoading() {
	return (
		// biome-ignore lint/a11y/useSemanticElements: <output> is for form results; a live-region div is the right fit for a page loading state.
		<div className="p-6 space-y-6 max-w-6xl mx-auto" role="status" aria-label="Loading">
			<span className="sr-only">Loading…</span>

			<div className="flex items-center justify-between gap-4">
				<div className="space-y-2">
					<Bar className="h-8 w-48" />
					<Bar className="h-4 w-64" />
				</div>
				<Bar className="h-9 w-28" />
			</div>

			<div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
				{["a", "b", "c"].map((key) => (
					<Card key={key} aria-hidden="true">
						<CardHeader>
							<Bar className="h-4 w-24" />
						</CardHeader>
						<CardContent>
							<Bar className="h-8 w-16" />
						</CardContent>
					</Card>
				))}
			</div>

			{["one", "two"].map((key) => (
				<Card key={key} aria-hidden="true">
					<CardHeader>
						<Bar className="h-5 w-40" />
					</CardHeader>
					<CardContent className="space-y-3">
						<Bar className="h-4 w-full" />
						<Bar className="h-4 w-11/12" />
						<Bar className="h-4 w-4/5" />
						<Bar className="h-4 w-2/3" />
					</CardContent>
				</Card>
			))}
		</div>
	);
}
