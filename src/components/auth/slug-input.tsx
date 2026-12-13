"use client";

import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugSchema } from "@/lib/validations";

interface SlugInputProps {
	value: string;
	onChange: (value: string) => void;
	error?: string;
}

interface AvailabilityResult {
	/** The slug this result belongs to; results for any other value are ignored. */
	value: string;
	available: boolean | null;
	error: string | null;
}

const CHECK_FAILED_MESSAGE = "Couldn't check availability right now";
const TAKEN_MESSAGE = "This agency URL slug is already taken";

function getValidationError(value: string): string | null {
	if (!value) return null;
	const result = slugSchema.safeParse(value);
	if (result.success) return null;
	return result.error.issues[0]?.message ?? "Invalid agency URL slug";
}

export function SlugInput({ value, onChange, error: externalError }: SlugInputProps) {
	// Snapshot of the value the parent's error was raised for. The external error is
	// only shown while the value is unchanged; once the user edits, live checks win.
	const [externalErrorFor, setExternalErrorFor] = useState<{
		error: string | undefined;
		value: string;
	}>({ error: externalError, value });
	if (externalError !== externalErrorFor.error) {
		setExternalErrorFor({ error: externalError, value });
	}

	const [checkingValue, setCheckingValue] = useState<string | null>(null);
	const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
	const latestValueRef = useRef(value);

	const validationError = getValidationError(value);
	const isValid = value !== "" && validationError === null;

	useEffect(() => {
		latestValueRef.current = value;

		if (!value || getValidationError(value) !== null) {
			setCheckingValue(null);
			return;
		}

		const timer = setTimeout(async () => {
			setCheckingValue(value);
			let result: AvailabilityResult;
			try {
				const res = await fetch(`/api/agencies/check-slug?slug=${encodeURIComponent(value)}`);
				const data = await res.json().catch(() => null);
				if (!res.ok) {
					const message =
						res.status === 400 && typeof data?.error === "string"
							? data.error
							: CHECK_FAILED_MESSAGE;
					result = { value, available: null, error: message };
				} else if (data?.available === true) {
					result = { value, available: true, error: null };
				} else {
					result = {
						value,
						available: false,
						error: typeof data?.error === "string" ? data.error : TAKEN_MESSAGE,
					};
				}
			} catch {
				result = { value, available: null, error: CHECK_FAILED_MESSAGE };
			}

			// Ignore out-of-order responses for values the user has already moved past.
			if (latestValueRef.current !== value) return;
			setAvailability(result);
			setCheckingValue(null);
		}, 300);

		return () => {
			clearTimeout(timer);
		};
	}, [value]);

	const currentAvailability = isValid && availability?.value === value ? availability : null;
	const checking = isValid && checkingValue === value;
	const showExternalError = Boolean(externalError) && externalErrorFor.value === value;

	const displayError =
		(showExternalError ? externalError : null) ??
		validationError ??
		(checking ? null : (currentAvailability?.error ?? null));

	const showAvailable = !displayError && !checking && currentAvailability?.available === true;
	const showTaken = !checking && currentAvailability?.available === false;

	return (
		<div className="space-y-2">
			<Label htmlFor="slug">Agency URL slug</Label>
			<div className="relative">
				<Input
					id="slug"
					placeholder="your-agency"
					value={value}
					onChange={(e) => onChange(e.target.value.toLowerCase())}
					autoComplete="off"
					autoCapitalize="none"
					spellCheck={false}
					aria-invalid={displayError ? true : undefined}
					aria-describedby={displayError ? "slug-error" : undefined}
				/>
				<div className="absolute right-3 top-1/2 -translate-y-1/2" aria-live="polite">
					{checking && (
						<Loader2
							className="h-4 w-4 animate-spin text-muted-foreground"
							aria-label="Checking availability"
						/>
					)}
					{showAvailable && (
						<CheckCircle2
							className="h-4 w-4 text-green-500"
							aria-label="Agency URL slug is available"
						/>
					)}
					{showTaken && <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />}
				</div>
			</div>
			{displayError && (
				<p id="slug-error" role="alert" className="text-sm text-destructive">
					{displayError}
				</p>
			)}
			{value && (
				<p className="text-sm text-muted-foreground">
					Your page: {typeof window !== "undefined" ? window.location.origin : ""}/{value}
				</p>
			)}
		</div>
	);
}
