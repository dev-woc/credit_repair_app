import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clients, clientTasks } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { clientTaskUpdateSchema } from "@/lib/validations";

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

async function getTask(agencyId: string, clientId: string, taskId: string) {
	return db.query.clientTasks.findFirst({
		where: and(
			eq(clientTasks.id, taskId),
			eq(clientTasks.clientId, clientId),
			eq(clientTasks.agencyId, agencyId),
		),
	});
}

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string; taskId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id, taskId } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const task = await getTask(agency.id, client.id, taskId);
	if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

	return NextResponse.json({ task });
}

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string; taskId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id, taskId } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const task = await getTask(agency.id, client.id, taskId);
	if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

	const body = await request.json();
	const result = clientTaskUpdateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	const updates: Record<string, unknown> = {
		...result.data,
		updatedAt: new Date(),
	};

	if (result.data.status === "submitted" && !task.submittedAt) {
		updates.submittedAt = new Date();
	}
	if (["approved", "rejected", "completed"].includes(result.data.status ?? "")) {
		updates.reviewedAt = new Date();
	}
	if (result.data.status === "completed" && !task.completedAt) {
		updates.completedAt = new Date();
	}

	const [updated] = await db
		.update(clientTasks)
		.set(updates)
		.where(and(eq(clientTasks.id, task.id), eq(clientTasks.agencyId, agency.id)))
		.returning();

	return NextResponse.json({ task: updated });
}

export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string; taskId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id, taskId } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const task = await getTask(agency.id, client.id, taskId);
	if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

	await db
		.delete(clientTasks)
		.where(and(eq(clientTasks.id, task.id), eq(clientTasks.agencyId, agency.id)));

	return NextResponse.json({ deleted: true });
}
