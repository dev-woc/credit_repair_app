import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ClientNotFound() {
	return (
		<div className="mx-auto max-w-6xl p-6">
			<Card>
				<CardContent className="flex flex-col items-start gap-4">
					<div className="space-y-2">
						<h1 className="text-xl font-semibold">Client not found</h1>
						<p className="text-sm text-muted-foreground">
							This client doesn&apos;t exist or you don&apos;t have access to it.
						</p>
					</div>
					<Button asChild>
						<Link href="/clients">Back to clients</Link>
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
