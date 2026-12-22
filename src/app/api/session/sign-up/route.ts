import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, teamMembers } from "@/lib/db/schema";
import { agencySchema } from "@/lib/validations";

const signUpSchema = agencySchema.extend({
	email: z.string().trim().email("Please enter a valid email"),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

const GENERIC_SIGN_UP_ERROR = "Something went wrong creating your account. Please try again.";

export async function POST(request: Request) {
	try {
		const body = await request.json().catch(() => null);
		const result = signUpSchema.safeParse(body);

		if (!result.success) {
			return NextResponse.json(
				{ error: result.error.issues[0]?.message ?? "Invalid signup data" },
				{ status: 400 },
			);
		}

		const slugTaken = await db.query.agencies.findFirst({
			where: eq(agencies.slug, result.data.slug),
		});
		if (slugTaken) {
			return NextResponse.json({ error: "That agency URL slug is already taken" }, { status: 409 });
		}

		const auth = getAuth();
		const { data: signUpData, error: signUpError } = await auth.signUp.email({
			email: result.data.email,
			password: result.data.password,
			name: result.data.name,
		});

		if (signUpError) {
			console.error("Session signup rejected by auth", signUpError);
			const status = typeof signUpError.status === "number" ? signUpError.status : undefined;
			if (status && status >= 400 && status < 500) {
				const message = typeof signUpError.message === "string" ? signUpError.message : "";
				const userExists = status === 422 || /already exists|user.*exist/i.test(message);
				return NextResponse.json(
					{
						error: userExists
							? "An account with this email already exists"
							: "Failed to create account",
					},
					{ status },
				);
			}
			return NextResponse.json({ error: GENERIC_SIGN_UP_ERROR }, { status: 500 });
		}

		const userId =
			signUpData &&
			typeof signUpData === "object" &&
			"user" in signUpData &&
			signUpData.user &&
			typeof signUpData.user === "object" &&
			"id" in signUpData.user &&
			typeof signUpData.user.id === "string"
				? signUpData.user.id
				: null;

		if (!userId) {
			return NextResponse.json(
				{ error: "Account created, but user details were not returned by auth" },
				{ status: 500 },
			);
		}

		const existingAgency = await db.query.agencies.findFirst({
			where: eq(agencies.ownerId, userId),
		});
		if (existingAgency) {
			return NextResponse.json({ agency: existingAgency }, { status: 200 });
		}

		const [agency] = await db
			.insert(agencies)
			.values({
				ownerId: userId,
				name: result.data.name,
				slug: result.data.slug,
			})
			.returning();

		await db.insert(teamMembers).values({
			agencyId: agency.id,
			userId,
			role: "owner",
		});

		return NextResponse.json({ agency }, { status: 201 });
	} catch (error) {
		console.error("Session signup failed", error);
		return NextResponse.json({ error: GENERIC_SIGN_UP_ERROR }, { status: 500 });
	}
}
