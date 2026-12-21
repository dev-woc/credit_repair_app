"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { clientIntakeSchema } from "@/lib/validations";
import type { ClientGoal } from "@/types";

const GOALS: { value: ClientGoal; label: string }[] = [
	{ value: "mortgage", label: "Mortgage Qualification" },
	{ value: "auto_loan", label: "Auto Loan" },
	{ value: "credit_card", label: "Credit Card Approval" },
	{ value: "general", label: "General Credit Improvement" },
];

export function IntakeForm() {
	const router = useRouter();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errors, setErrors] = useState<Record<string, string>>({});

	const [form, setForm] = useState({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		notes: "",
		goals: [] as ClientGoal[],
	});

	const toggleGoal = (goal: ClientGoal) => {
		setForm((prev) => ({
			...prev,
			goals: prev.goals.includes(goal)
				? prev.goals.filter((g) => g !== goal)
				: [...prev.goals, goal],
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setErrors({});

		const result = clientIntakeSchema.safeParse({
			...form,
			phone: form.phone || undefined,
			notes: form.notes || undefined,
		});

		if (!result.success) {
			const fieldErrors: Record<string, string> = {};
			for (const issue of result.error.issues) {
				const key = issue.path[0];
				if (typeof key === "string" && !fieldErrors[key]) fieldErrors[key] = issue.message;
			}
			setErrors(fieldErrors);

			const focusOrder = ["firstName", "lastName", "email", "phone", "goals", "notes"];
			const firstInvalid = focusOrder.find((f) => fieldErrors[f]);
			if (firstInvalid === "goals") {
				document.getElementById("goal-0")?.focus();
			} else if (firstInvalid) {
				document.getElementById(firstInvalid)?.focus();
			}
			return;
		}

		setIsSubmitting(true);
		try {
			const res = await fetch("/api/clients", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(result.data),
			});

			if (!res.ok) {
				const data = await res.json().catch(() => null);
				toast.error(data?.error ?? `Failed to create client (${res.status})`);
				return;
			}

			const { client } = await res.json();
			toast.success(`${client.firstName} ${client.lastName} added successfully`);
			router.push(`/clients/${client.id}`);
		} catch {
			toast.error("Something went wrong. Please try again.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-6 max-w-2xl" noValidate>
			<Card>
				<CardHeader>
					<CardTitle>Client Information</CardTitle>
					<CardDescription>Basic contact details for the new client</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="firstName">First Name *</Label>
							<Input
								id="firstName"
								value={form.firstName}
								onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
								placeholder="Jane"
								aria-invalid={errors.firstName ? "true" : undefined}
								aria-describedby={errors.firstName ? "firstName-error" : undefined}
							/>
							{errors.firstName && (
								<p id="firstName-error" role="alert" className="text-xs text-destructive">
									{errors.firstName}
								</p>
							)}
						</div>
						<div className="space-y-2">
							<Label htmlFor="lastName">Last Name *</Label>
							<Input
								id="lastName"
								value={form.lastName}
								onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
								placeholder="Smith"
								aria-invalid={errors.lastName ? "true" : undefined}
								aria-describedby={errors.lastName ? "lastName-error" : undefined}
							/>
							{errors.lastName && (
								<p id="lastName-error" role="alert" className="text-xs text-destructive">
									{errors.lastName}
								</p>
							)}
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="email">Email *</Label>
						<Input
							id="email"
							type="email"
							value={form.email}
							onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
							placeholder="jane@example.com"
							aria-invalid={errors.email ? "true" : undefined}
							aria-describedby={errors.email ? "email-error" : undefined}
						/>
						{errors.email && (
							<p id="email-error" role="alert" className="text-xs text-destructive">
								{errors.email}
							</p>
						)}
					</div>

					<div className="space-y-2">
						<Label htmlFor="phone">Phone (optional)</Label>
						<Input
							id="phone"
							type="tel"
							value={form.phone}
							onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
							placeholder="(555) 123-4567"
							aria-invalid={errors.phone ? "true" : undefined}
							aria-describedby={errors.phone ? "phone-error" : undefined}
						/>
						{errors.phone && (
							<p id="phone-error" role="alert" className="text-xs text-destructive">
								{errors.phone}
							</p>
						)}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle id="goals-label">Credit Goals *</CardTitle>
					<CardDescription>What is this client working toward?</CardDescription>
				</CardHeader>
				<CardContent>
					{/* biome-ignore lint/a11y/useSemanticElements: button group grid layout; fieldset/legend would disrupt the existing card-based visual structure. */}
					<div
						className="grid grid-cols-1 sm:grid-cols-2 gap-3"
						role="group"
						aria-labelledby="goals-label"
						aria-describedby={errors.goals ? "goals-error" : undefined}
					>
						{GOALS.map((goal, index) => {
							const selected = form.goals.includes(goal.value);
							return (
								<button
									key={goal.value}
									id={`goal-${index}`}
									type="button"
									onClick={() => toggleGoal(goal.value)}
									aria-pressed={selected}
									className={`rounded-md border px-4 py-3 text-sm text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
										selected
											? "border-primary bg-primary/5 text-primary font-medium"
											: "border-muted-foreground/20 hover:border-primary/50"
									}`}
								>
									{goal.label}
								</button>
							);
						})}
					</div>
					{errors.goals && (
						<p id="goals-error" role="alert" className="text-xs text-destructive mt-2">
							{errors.goals}
						</p>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Internal Notes</CardTitle>
					<CardDescription>Optional notes visible only to your agency</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="space-y-2">
						<Label htmlFor="notes" className="sr-only">
							Internal notes
						</Label>
						<Textarea
							id="notes"
							value={form.notes}
							onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
							placeholder="Referred by..."
							rows={3}
							maxLength={500}
							aria-invalid={errors.notes ? "true" : undefined}
							aria-describedby={errors.notes ? "notes-error" : undefined}
						/>
						{errors.notes && (
							<p id="notes-error" role="alert" className="text-xs text-destructive">
								{errors.notes}
							</p>
						)}
					</div>
				</CardContent>
			</Card>

			<Button type="submit" disabled={isSubmitting} className="w-full">
				{isSubmitting ? "Creating Client..." : "Create Client & Generate Contract"}
			</Button>
		</form>
	);
}
