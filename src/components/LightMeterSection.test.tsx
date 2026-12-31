import { useState } from "react";
import { jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LightMeterSection } from "./LightMeterSection";
import { createDefaultLightMeter, type LightMeter } from "../types/LightMeter";

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

let latest: LightMeter;

function Harness({ initial }: { initial: LightMeter }) {
  const [lightMeter, setLightMeter] = useState(initial);
  return (
    <LightMeterSection
      lightMeter={lightMeter}
      onChange={(value) => {
        latest = value;
        setLightMeter(value);
      }}
    />
  );
}

const renderSection = (overrides: Partial<LightMeter> = {}) =>
  render(<Harness initial={{ ...createDefaultLightMeter(), ...overrides }} />);

describe("LightMeterSection", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows what the meter reads as and its error", async () => {
    renderSection();

    await userEvent.type(screen.getByLabelText("EV 12 aperture"), "8");
    await userEvent.type(screen.getByLabelText("EV 12 speed"), "1/125");

    expect(screen.getByText("EV 13.0")).toBeInTheDocument();
    expect(screen.getByText("-1.00")).toBeInTheDocument();
    expect(screen.getByTitle("Out of tolerance")).toBeInTheDocument();
  });

  it("carries the aperture down so only speeds need typing", async () => {
    renderSection();

    await userEvent.type(screen.getByLabelText("EV 9 aperture"), "5.6{enter}");
    await userEvent.keyboard("1/15{enter}1/125{enter}");

    expect(screen.getByLabelText("EV 15 speed")).toHaveFocus();
    expect(latest.readings.map((r) => r.after)).toEqual([
      { aperture: "5.6", speed: "1/15" },
      { aperture: "5.6", speed: "1/125" },
      { aperture: "5.6", speed: "" },
    ]);
  });

  it("recalculates when the ISO changes", async () => {
    renderSection();
    await userEvent.type(screen.getByLabelText("EV 12 aperture"), "8");
    await userEvent.type(screen.getByLabelText("EV 12 speed"), "1/250");

    await userEvent.clear(screen.getByLabelText("ISO"));
    await userEvent.type(screen.getByLabelText("ISO"), "400");

    expect(screen.getByText("EV 12.0")).toBeInTheDocument();
  });

  it("flags a setting it can't read", async () => {
    renderSection();
    await userEvent.type(screen.getByLabelText("EV 9 speed"), "fast");
    expect(screen.getByLabelText("EV 9 speed")).toBeInvalid();
  });

  it("keeps before and after settings separate", async () => {
    renderSection({ showBefore: true });

    await userEvent.type(screen.getByLabelText("EV 9 before aperture"), "8");
    await userEvent.type(screen.getByLabelText("EV 9 after aperture"), "4");

    expect(latest.readings[0].before.aperture).toBe("8");
    expect(latest.readings[0].after.aperture).toBe("4");
  });

  it("asks before removing an EV that has data", async () => {
    jest.spyOn(window, "confirm").mockReturnValue(false);
    renderSection();
    await userEvent.type(screen.getByLabelText("EV 9 speed"), "1/8");

    await userEvent.click(screen.getByLabelText("Remove EV 9"));

    expect(latest.readings).toHaveLength(3);
  });
});
