import { ArrowRight, FileText, ShieldCheck, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PortalAccessForm } from "@/components/portal/portal-access-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Client portal" };

const highlights = [
	{
		icon: ShieldCheck,
		title: "Private access",
		description: "Use an invite code to open only your case workspace.",
	},
	{
		icon: Upload,
		title: "File requests",
		description: "See what your agency still needs and upload it in one place.",
	},
	{
		icon: FileText,
		title: "Case progress",
		description: "Review letters, updates, and task history without email noise.",
	},
];

export default function PortalLandingPage() {
	return (
		<div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
			<section className="space-y-6">
				<div className="space-y-4">
					<p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">Member access</p>
					<h1 className="max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
						Upload documents, track progress, and keep your case moving.
					</h1>
					<p className="max-w-2xl text-lg text-muted-foreground">
						The portal gives clients a simple place to see open requests, review documents, and stay
						synced with the agency without extra back-and-forth.
					</p>
				</div>

				<div className="flex flex-wrap gap-3">
					<Button asChild size="lg">
						<Link href="/portal/demo-portal">
							Open demo portal
							<ArrowRight className="h-4 w-4" />
						</Link>
					</Button>
					<Button asChild size="lg" variant="outline">
						<Link href="/login">Agency sign-in</Link>
					</Button>
				</div>

				<div className="grid gap-4 sm:grid-cols-3">
					{highlights.map((item) => {
						const Icon = item.icon;
						return (
							<Card key={item.title} className="border-border/60 bg-background/80 shadow-md">
								<CardHeader className="pb-3">
									<div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
										<Icon className="h-5 w-5 text-muted-foreground" />
									</div>
									<CardTitle className="text-base">{item.title}</CardTitle>
								</CardHeader>
								<CardContent>
									<CardDescription>{item.description}</CardDescription>
								</CardContent>
							</Card>
						);
					})}
				</div>
			</section>

			<section className="lg:pl-8">
				<PortalAccessForm />
			</section>
		</div>
	);
}
