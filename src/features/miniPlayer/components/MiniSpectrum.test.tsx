import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/helpers/renderWithProviders";

const setActive = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@/lib/api/audio", () => ({ audioSpectrumSetActive: setActive }));

import { MiniSpectrum } from "./MiniSpectrum";

describe("MiniSpectrum", () => {
	beforeEach(() => setActive.mockClear());

	it("is always present, on or off, so the player height never changes", () => {
		const on = renderWithProviders(<MiniSpectrum enabled isPlaying />);
		expect(on.container.querySelector(".mini-player__viz")).not.toBeNull();
		const off = renderWithProviders(<MiniSpectrum enabled={false} isPlaying />);
		expect(off.container.querySelector(".mini-player__viz")).not.toBeNull();
	});

	it("draws nothing while switched off", () => {
		const { container } = renderWithProviders(<MiniSpectrum enabled={false} isPlaying />);
		expect(container.querySelector("canvas")).toBeNull();
		expect(container.querySelector(".mini-player__viz--off")).not.toBeNull();
	});

	it("never asks the engine for spectrum while switched off", () => {
		renderWithProviders(<MiniSpectrum enabled={false} isPlaying />);
		expect(setActive).not.toHaveBeenCalled();
	});

	it("never asks the engine for spectrum while nothing is playing", () => {
		renderWithProviders(<MiniSpectrum enabled isPlaying={false} />);
		expect(setActive).not.toHaveBeenCalled();
	});
});
