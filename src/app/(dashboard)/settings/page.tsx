import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies } from "@/lib/db/schema";

function capitalize(value: string) {
	return value.charAt(0).toUpperCase() + value.slice(1);
}

export default async function SettingsPage() {
	const { data } = await getAuth().getSession();
	if (!data?.user) redirect("/login");

	const agency = await db.query.agencies.findFirst({
		where: eq(agencies.ownerId, data.user.id),
	});
	if (!agency) redirect("/signup");

	const created = agency.createdAt.toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});

	return (
		<div className="mx-auto max-w-3xl space-y-6 p-6">
			<div>
				<h1 className="text-2xl font-bold">Settings</h1>
				<p className="text-muted-foreground text-sm">
					Your agency details. Editing is coming in a later phase.
				</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Agency</CardTitle>
				</CardHeader>
				<CardContent>
					<dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
						<dt className="text-muted-foreground">Agency name</dt>
						<dd>{agency.name}</dd>
						<dt className="text-muted-foreground">Slug</dt>
						<dd>
							<code>{agency.slug}</code>
						</dd>
						<dt className="text-muted-foreground">Plan</dt>
						<dd>{capitalize(agency.plan)}</dd>
						<dt className="text-muted-foreground">Created</dt>
						<dd>{created}</dd>
						<dt className="text-muted-foreground">Account email</dt>
						<dd>{data.user.email}</dd>
					</dl>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Account</CardTitle>
				</CardHeader>
				<CardContent>
					<p className="text-sm">Use Sign Out in the navigation menu to end your session.</p>
				</CardContent>
			</Card>
		</div>
	);
}
