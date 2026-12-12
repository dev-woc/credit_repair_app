"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginErrors = { email?: string; password?: string; general?: string };

const emailSchema = z.string().email();

function validateLogin(email: string, password: string): LoginErrors {
	const errors: LoginErrors = {};
	const trimmedEmail = email.trim();
	if (!trimmedEmail) {
		errors.email = "Email is required";
	} else if (!emailSchema.safeParse(trimmedEmail).success) {
		errors.email = "Please enter a valid email";
	}
	if (!password) {
		errors.password = "Password is required";
	}
	return errors;
}

export function LoginForm() {
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [errors, setErrors] = useState<LoginErrors>({});
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		const validationErrors = validateLogin(email, password);
		if (validationErrors.email || validationErrors.password) {
			setErrors(validationErrors);
			return;
		}

		setLoading(true);
		setErrors({});

		try {
			const response = await fetch("/api/session/sign-in", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email: email.trim(),
					password,
				}),
			});

			if (!response.ok) {
				const data = await response.json().catch(() => null);
				setErrors({ general: data?.error || "Invalid email or password" });
				setLoading(false);
				return;
			}

			router.push("/dashboard");
		} catch {
			setErrors({ general: "Something went wrong. Please try again." });
			setLoading(false);
		}
	};

	return (
		<form onSubmit={handleSubmit} className="space-y-4" noValidate>
			<div className="space-y-2">
				<Label htmlFor="email">Email</Label>
				<Input
					id="email"
					type="email"
					inputMode="email"
					autoComplete="email"
					placeholder="you@example.com"
					value={email}
					onChange={(e) => {
						setEmail(e.target.value);
						setErrors((prev) => ({ ...prev, email: undefined, general: undefined }));
					}}
					aria-invalid={errors.email ? "true" : undefined}
					aria-describedby={errors.email ? "email-error" : undefined}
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
					autoComplete="current-password"
					placeholder="Your password"
					value={password}
					onChange={(e) => {
						setPassword(e.target.value);
						setErrors((prev) => ({ ...prev, password: undefined, general: undefined }));
					}}
					aria-invalid={errors.password ? "true" : undefined}
					aria-describedby={errors.password ? "password-error" : undefined}
				/>
				{errors.password && (
					<p id="password-error" role="alert" className="text-sm text-destructive">
						{errors.password}
					</p>
				)}
			</div>

			{errors.general && (
				<p id="form-error" role="alert" className="text-sm text-destructive text-center">
					{errors.general}
				</p>
			)}

			<Button type="submit" className="w-full" disabled={loading}>
				{loading ? "Signing in..." : "Sign In"}
			</Button>
		</form>
	);
}
