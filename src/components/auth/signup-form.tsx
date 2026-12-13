"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupSchema } from "@/lib/validations";
import { SlugInput } from "./slug-input";

type Field = "name" | "email" | "password" | "slug";

interface FormValues {
	name: string;
	email: string;
	password: string;
	slug: string;
}

type FormErrors = Partial<Record<Field | "general", string>>;

const FIELDS: readonly Field[] = ["name", "email", "password", "slug"];

function validateAll(values: FormValues): FormErrors {
	const result = signupSchema.safeParse(values);
	if (result.success) return {};
	const errors: FormErrors = {};
	for (const issue of result.error.issues) {
		const key = issue.path[0];
		if (typeof key === "string" && (FIELDS as readonly string[]).includes(key)) {
			const field = key as Field;
			if (!errors[field]) errors[field] = issue.message;
		}
	}
	return errors;
}

export function SignupForm() {
	const router = useRouter();
	const [values, setValues] = useState<FormValues>({
		name: "",
		email: "",
		password: "",
		slug: "",
	});
	const [errors, setErrors] = useState<FormErrors>({});
	const [submitted, setSubmitted] = useState(false);
	const [loading, setLoading] = useState(false);

	const updateField = (field: Field, value: string) => {
		const nextValues = { ...values, [field]: value };
		setValues(nextValues);
		setErrors((prev) => {
			const next: FormErrors = { ...prev };
			delete next[field];
			delete next.general;
			// After the first submit attempt, show the field's live message as the user types.
			// The username field runs its own live validation inside SlugInput.
			if (submitted && field !== "slug") {
				const message = validateAll(nextValues)[field];
				if (message) next[field] = message;
			}
			return next;
		});
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSubmitted(true);

		const validationErrors = validateAll(values);
		setErrors(validationErrors);
		if (Object.keys(validationErrors).length > 0) return;

		setLoading(true);

		try {
			const response = await fetch("/api/session/sign-up", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email: values.email.trim(),
					password: values.password,
					name: values.name.trim(),
					slug: values.slug,
				}),
			});

			if (!response.ok) {
				const data = await response.json().catch(() => null);
				setErrors({ general: data?.error || "Failed to create account" });
				setLoading(false);
				return;
			}

			router.push("/dashboard");
		} catch {
			setErrors({ general: "Something went wrong. Please try again." });
			setLoading(false);
		}
	};

	const a11y = (field: Field) =>
		errors[field]
			? { "aria-invalid": true as const, "aria-describedby": `${field}-error` }
			: { "aria-invalid": undefined, "aria-describedby": undefined };

	return (
		<form onSubmit={handleSubmit} className="space-y-4" noValidate>
			<div className="space-y-2">
				<Label htmlFor="name">Agency Name</Label>
				<Input
					id="name"
					placeholder="Your agency name"
					autoComplete="organization"
					value={values.name}
					onChange={(e) => updateField("name", e.target.value)}
					{...a11y("name")}
				/>
				{errors.name && (
					<p id="name-error" role="alert" className="text-sm text-destructive">
						{errors.name}
					</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="email">Email</Label>
				<Input
					id="email"
					type="email"
					inputMode="email"
					autoComplete="email"
					placeholder="you@example.com"
					value={values.email}
					onChange={(e) => updateField("email", e.target.value)}
					{...a11y("email")}
				/>
				{errors.email && (
					<p id="email-error" role="alert" className="text-sm text-destructive">
						{errors.email}
					</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="password">Password</Label>
				<Input
					id="password"
					type="password"
					autoComplete="new-password"
					placeholder="At least 8 characters"
					value={values.password}
					onChange={(e) => updateField("password", e.target.value)}
					{...a11y("password")}
				/>
				{errors.password && (
					<p id="password-error" role="alert" className="text-sm text-destructive">
						{errors.password}
					</p>
				)}
			</div>

			<SlugInput
				value={values.slug}
				onChange={(value) => updateField("slug", value)}
				error={errors.slug}
			/>

			{errors.general && (
				<p id="form-error" role="alert" className="text-sm text-destructive text-center">
					{errors.general}
				</p>
			)}

			<Button type="submit" className="w-full" disabled={loading}>
				{loading ? "Creating Account..." : "Create Account"}
			</Button>
		</form>
	);
}
