import { Card, CardContent, CardHeader } from "@/components/ui/card";

function Bar({ className }: { className: string }) {
	return <div className={`animate-pulse rounded-md bg-muted ${className}`} />;
}

export default function SettingsLoading() {
	return (
		// biome-ignore lint/a11y/useSemanticElements: <output> is for form results; a live-region div is the right fit for a page loading state.
		<div className="mx-auto max-w-3xl space-y-6 p-6" role="status" aria-label="Loading">
			<span className="sr-only">Loading…</span>

			<div className="space-y-2">
				<Bar className="h-8 w-32" />
				<Bar className="h-4 w-80" />
			</div>

			<Card aria-hidden="true">
				<CardHeader>
					<Bar className="h-5 w-24" />
				</CardHeader>
				<CardContent className="space-y-3">
					{["a", "b", "c", "d", "e"].map((key) => (
						<div key={key} className="flex gap-6">
							<Bar className="h-4 w-28" />
							<Bar className="h-4 w-48" />
						</div>
					))}
				</CardContent>
			</Card>

			<Card aria-hidden="true">
				<CardHeader>
					<Bar className="h-5 w-24" />
				</CardHeader>
				<CardContent>
					<Bar className="h-4 w-3/4" />
				</CardContent>
			</Card>
		</div>
	);
}
