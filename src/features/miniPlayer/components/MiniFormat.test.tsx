import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/helpers/renderWithProviders";
import { MiniFormat } from "./MiniFormat";

describe("MiniFormat", () => {
	it("shows the format line, with the full text as its tooltip", () => {
		renderWithProviders(<MiniFormat format="FLAC · 1411 kbps · 24/96 kHz" />);
		const line = screen.getByText("FLAC · 1411 kbps · 24/96 kHz");
		expect(line.getAttribute("title")).toBe("FLAC · 1411 kbps · 24/96 kHz");
	});

	it("keeps its line when the format is unknown, so the height never changes", () => {
		const { container } = renderWithProviders(<MiniFormat format={null} />);
		const line = container.querySelector(".mini-player__format");
		expect(line).not.toBeNull();
		expect(line?.textContent).toBe("\u00a0");
	});
});
