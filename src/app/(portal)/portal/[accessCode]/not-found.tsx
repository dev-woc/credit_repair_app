import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PortalAccessNotFound() {
	return (
		<div className="mx-auto max-w-xl">
			<Card className="border-border/60 bg-background/80 shadow-md">
				<CardContent className="flex flex-col items-start gap-4">
					<div className="space-y-2">
						<h1 className="text-xl font-semibold">Invalid or expired access code</h1>
						<p className="text-sm text-muted-foreground">
							We couldn&apos;t open a case workspace with this link. Check the link from your agency
							or request a new invite.
						</p>
					</div>
					<Button asChild>
						<Link href="/portal">Back to portal access</Link>
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
