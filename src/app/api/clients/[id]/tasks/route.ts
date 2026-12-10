import { and, desc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clientPortalUsers, clients, clientTasks } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { clientTaskCreateSchema } from "@/lib/validations";

async function getUser() {
	const { data } = await getAuth().getSession();
	return data?.user ?? null;
}

async function getAgency(userId: string) {
	return db.query.agencies.findFirst({ where: eq(agencies.ownerId, userId) });
}

async function getClient(agencyId: string, clientId: string) {
	return db.query.clients.findFirst({
		where: and(eq(clients.id, clientId), eq(clients.agencyId, agencyId)),
	});
}

async function getPortalUser(clientId: string, portalUserId?: string) {
	if (!portalUserId) return null;
	return db.query.clientPortalUsers.findFirst({
		where: and(eq(clientPortalUsers.id, portalUserId), eq(clientPortalUsers.clientId, clientId)),
	});
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const tasks = await db.query.clientTasks.findMany({
		where: eq(clientTasks.clientId, client.id),
		orderBy: [desc(clientTasks.createdAt)],
	});

	return NextResponse.json({ tasks });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const body = await request.json();
	const result = clientTaskCreateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	const portalUser = await getPortalUser(client.id, result.data.clientPortalUserId);
	if (result.data.clientPortalUserId && !portalUser) {
		return NextResponse.json({ error: "Portal user not found" }, { status: 404 });
	}

	const [task] = await db
		.insert(clientTasks)
		.values({
			agencyId: agency.id,
			clientId: client.id,
			clientPortalUserId: portalUser?.id ?? null,
			title: result.data.title,
			description: result.data.description ?? "",
			status: result.data.status ?? "open",
			priority: result.data.priority ?? "medium",
			dueDate: result.data.dueDate ?? null,
		})
		.returning();

	return NextResponse.json({ task }, { status: 201 });
}
