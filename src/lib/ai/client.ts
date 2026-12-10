// Minimal Claude Messages API client using built-in fetch (no SDK dependency).
// Docs: https://platform.claude.com/docs/en/api/messages
//       https://platform.claude.com/docs/en/api/errors
// NOTE: no sampling params are sent so this works on every anthropic-version.

export const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
export const ANTHROPIC_VERSION = "2023-06-01";
export const DEFAULT_MODEL = "claude-sonnet-5-5";

export class AiConfigError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "AiConfigError";
	}
}

export class AiApiError extends Error {
	status: number;
	errorType: string | null;
	constructor(message: string, status: number, errorType: string | null) {
		super(message);
		this.name = "AiApiError";
		this.status = status;
		this.errorType = errorType;
	}
}

export interface ClaudeMessage {
	role: "user" | "assistant";
	content: string;
}

export interface CompleteParams {
	system: string;
	messages: ClaudeMessage[];
	maxTokens: number;
}

export interface CompleteResult {
	text: string;
	stopReason: string | null;
	usage: { inputTokens?: number; outputTokens?: number };
	model: string;
}

export interface ClaudeClient {
	complete(params: CompleteParams): Promise<CompleteResult>;
}

export interface CreateClaudeClientOptions {
	apiKey?: string;
	model?: string;
	fetchImpl?: typeof fetch;
	maxRetries?: number;
	/** Base backoff in ms (doubles each retry). Mainly lowered in tests. */
	retryBaseDelayMs?: number;
}

function isRetryable(status: number): boolean {
	return status === 429 || status === 529 || (status >= 500 && status < 600);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createClaudeClient(options: CreateClaudeClientOptions = {}): ClaudeClient {
	const maxRetries = options.maxRetries ?? 2;
	const baseDelay = options.retryBaseDelayMs ?? 500;

	return {
		async complete({ system, messages, maxTokens }) {
			const apiKey = options.apiKey ?? process.env.ANTHROPIC_API_KEY;
			if (!apiKey) {
				throw new AiConfigError("ANTHROPIC_API_KEY is not set");
			}
			const model = options.model ?? process.env.ANTHROPIC_MODEL ?? DEFAULT_MODEL;
			const doFetch = options.fetchImpl ?? fetch;
			const body = JSON.stringify({ model, max_tokens: maxTokens, system, messages });

			for (let attempt = 0; ; attempt++) {
				const res = await doFetch(ANTHROPIC_API_URL, {
					method: "POST",
					headers: {
						"x-api-key": apiKey,
						"anthropic-version": ANTHROPIC_VERSION,
						"content-type": "application/json",
					},
					body,
				});

				if (res.ok) {
					const data = (await res.json()) as {
						content?: Array<{ type: string; text?: string }>;
						stop_reason?: string | null;
						usage?: { input_tokens?: number; output_tokens?: number };
						model?: string;
					};
					const text = (data.content ?? [])
						.filter((b) => b.type === "text" && typeof b.text === "string")
						.map((b) => b.text as string)
						.join("");
					return {
						text,
						stopReason: data.stop_reason ?? null,
						usage: {
							inputTokens: data.usage?.input_tokens,
							outputTokens: data.usage?.output_tokens,
						},
						model: data.model ?? model,
					};
				}

				if (isRetryable(res.status) && attempt < maxRetries) {
					await sleep(baseDelay * 2 ** attempt);
					continue;
				}

				let errorType: string | null = null;
				let message = `Anthropic API error (${res.status})`;
				try {
					const err = (await res.json()) as { error?: { type?: string; message?: string } };
					errorType = err.error?.type ?? null;
					if (err.error?.message) message = err.error.message;
				} catch {
					// non-JSON error body
				}
				throw new AiApiError(message, res.status, errorType);
			}
		},
	};
}
