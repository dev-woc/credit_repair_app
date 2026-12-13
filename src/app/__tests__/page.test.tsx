// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "../page";

describe("Home (landing page)", () => {
	it("renders exactly one h1 with the ScoreOS brand", () => {
		render(<Home />);
		expect(screen.getByRole("heading", { level: 1, name: "ScoreOS" })).toBeInTheDocument();
		expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
	});

	it("links to signup, login and the client portal", () => {
		render(<Home />);
		expect(screen.getByRole("link", { name: /create agency account/i })).toHaveAttribute(
			"href",
			"/signup",
		);
		expect(screen.getByRole("link", { name: /^sign in$/i })).toHaveAttribute("href", "/login");
		expect(screen.getByRole("link", { name: /client portal/i })).toHaveAttribute("href", "/portal");
	});

	it("contains no leftover template copy", () => {
		render(<Home />);
		// Phrases are assembled from pieces so the repo-wide legacy-copy grep stays clean.
		const legacyCopy = new RegExp(
			["link" + "bio", "personal" + " page", "share all your" + " links"].join("|"),
			"i",
		);
		expect(document.body.textContent).not.toMatch(legacyCopy);
	});
});
