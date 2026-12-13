import { FileSignature, Gauge, LayoutDashboard, ListChecks, UserPlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const features = [
	{
		icon: UserPlus,
		title: "Client intake",
		description: "Onboard new clients with structured intake forms and secure document collection.",
	},
	{
		icon: FileSignature,
		title: "CROA contracts",
		description:
			"Send CROA-compliant service agreements with the required disclosures and cancellation notice.",
	},
	{
		icon: ListChecks,
		title: "Dispute tracking",
		description: "Track every dispute letter and bureau response across all three credit bureaus.",
	},
	{
		icon: LayoutDashboard,
		title: "Client portal",
		description: "Give clients a portal to follow their progress, sign documents and upload files.",
	},
];

export default function Home() {
	return (
		<main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
			<div className="flex w-full max-w-3xl flex-col items-center gap-10 text-center">
				<div className="flex flex-col items-center gap-6">
					<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
						<Gauge className="h-8 w-8" aria-hidden="true" />
					</div>

					<div className="max-w-xl space-y-3">
						<h1 className="text-4xl font-bold tracking-tight">ScoreOS</h1>
						<p className="text-lg text-muted-foreground">
							The operating system for credit repair agencies — client intake, CROA-compliant
							contracts, dispute tracking, and a client portal in one place.
						</p>
					</div>

					<div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
						<Button asChild size="lg" className="w-full sm:w-auto">
							<Link href="/signup">Create agency account</Link>
						</Button>
						<Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
							<Link href="/login">Sign in</Link>
						</Button>
					</div>

					<Button asChild variant="link" className="w-full sm:w-auto">
						<Link href="/portal">Client portal</Link>
					</Button>
				</div>

				<section aria-labelledby="features-heading" className="w-full">
					<h2 id="features-heading" className="sr-only">
						Features
					</h2>
					<ul className="grid w-full gap-4 text-left sm:grid-cols-2">
						{features.map(({ icon: Icon, title, description }) => (
							<li
								key={title}
								className="flex gap-3 rounded-xl border bg-card p-4 text-card-foreground"
							>
								<Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
								<div className="min-w-0 space-y-1">
									<h3 className="font-semibold">{title}</h3>
									<p className="text-sm text-muted-foreground">{description}</p>
								</div>
							</li>
						))}
					</ul>
				</section>
			</div>
		</main>
	);
}
