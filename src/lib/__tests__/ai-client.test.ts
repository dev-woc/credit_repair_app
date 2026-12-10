import { afterEach, describe, expect, it, vi } from "vitest";
import { AiApiError, AiConfigError, createClaudeClient } from "@/lib/ai/client";

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});
}

const okBody = {
	content: [
		{ type: "text", text: "Hello " },
		{ type: "text", text: "world" },
	],
	stop_reason: "end_turn",
	usage: { input_tokens: 3, output_tokens: 5 },
	model: "claude-sonnet-5-5",
};

const params = {
	system: "sys",
	messages: [{ role: "user" as const, content: "hi" }],
	maxTokens: 50,
};

describe("createClaudeClient", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it("posts to the Messages API with the right headers and no temperature", async () => {
		const fetchImpl = vi.fn(async () => jsonResponse(200, okBody));
		const client = createClaudeClient({ apiKey: "k", fetchImpl: fetchImpl as never });
		const res = await client.complete(params);

		expect(res.text).toBe("Hello world");
		expect(res.stopReason).toBe("end_turn");
		expect(res.usage.outputTokens).toBe(5);

		const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
		expect(url).toBe("https://api.anthropic.com/v1/messages");
		const headers = init.headers as Record<string, string>;
		expect(headers["x-api-key"]).toBe("k");
		expect(headers["anthropic-version"]).toBe("2023-06-01");
		const body = JSON.parse(init.body as string);
		expect(body.model).toBe("claude-sonnet-5-5");
		expect(body.max_tokens).toBe(50);
		expect(body).not.toHaveProperty("temperature");
	});

	it("throws AiConfigError at call time when the key is missing", async () => {
		vi.stubEnv("ANTHROPIC_API_KEY", "");
		const fetchImpl = vi.fn();
		const client = createClaudeClient({ fetchImpl: fetchImpl as never });
		await expect(client.complete(params)).rejects.toBeInstanceOf(AiConfigError);
		expect(fetchImpl).not.toHaveBeenCalled();
	});

	it("uses ANTHROPIC_MODEL when set", async () => {
		vi.stubEnv("ANTHROPIC_API_KEY", "envkey");
		vi.stubEnv("ANTHROPIC_MODEL", "claude-opus-5-5");
		const fetchImpl = vi.fn(async () => jsonResponse(200, okBody));
		await createClaudeClient({ fetchImpl: fetchImpl as never }).complete(params);
		const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
		expect(JSON.parse(init.body as string).model).toBe("claude-opus-5-5");
	});

	it("retries 529 and then succeeds", async () => {
		const fetchImpl = vi
			.fn()
			.mockResolvedValueOnce(
				jsonResponse(529, { type: "error", error: { type: "overloaded_error", message: "busy" } }),
			)
			.mockResolvedValueOnce(jsonResponse(200, okBody));
		const client = createClaudeClient({ apiKey: "k", fetchImpl, retryBaseDelayMs: 1 });
		const res = await client.complete(params);
		expect(res.text).toBe("Hello world");
		expect(fetchImpl).toHaveBeenCalledTimes(2);
	});

	it("gives up after 2 retries on persistent 500", async () => {
		const fetchImpl = vi.fn(async () =>
			jsonResponse(500, { type: "error", error: { type: "api_error", message: "boom" } }),
		);
		const client = createClaudeClient({
			apiKey: "k",
			fetchImpl: fetchImpl as never,
			retryBaseDelayMs: 1,
		});
		await expect(client.complete(params)).rejects.toMatchObject({ status: 500 });
		expect(fetchImpl).toHaveBeenCalledTimes(3);
	});

	it("does not retry a 400", async () => {
		const fetchImpl = vi.fn(async () =>
			jsonResponse(400, {
				type: "error",
				error: { type: "invalid_request_error", message: "bad" },
			}),
		);
		const client = createClaudeClient({
			apiKey: "k",
			fetchImpl: fetchImpl as never,
			retryBaseDelayMs: 1,
		});
		const err = await client.complete(params).catch((e) => e);
		expect(err).toBeInstanceOf(AiApiError);
		expect(err.status).toBe(400);
		expect(err.errorType).toBe("invalid_request_error");
		expect(fetchImpl).toHaveBeenCalledTimes(1);
	});
});
