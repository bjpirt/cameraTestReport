import { useState } from "react";
import { jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AutoExposureSection } from "./AutoExposureSection";
import { createDefaultAutoExposure, type AutoExposure } from "../types/AutoExposure";

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

let latest: AutoExposure;

function Harness({ initial }: { initial: AutoExposure }) {
  const [autoExposure, setAutoExposure] = useState(initial);
  return (
    <AutoExposureSection
      autoExposure={autoExposure}
      onChange={(value) => {
        latest = value;
        setAutoExposure(value);
      }}
    />
  );
}

const renderSection = (overrides: Partial<AutoExposure> = {}) =>
  render(<Harness initial={{ ...createDefaultAutoExposure(), ...overrides }} />);

describe("AutoExposureSection", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("saves a typed negative error and marks it out of tolerance", async () => {
    renderSection();

    await userEvent.type(screen.getByLabelText("EV 9 error"), "-0.7");

    expect(latest.sets[0].readings[0].after).toBe(-0.7);
    expect(screen.getByTitle("Out of tolerance")).toBeInTheDocument();
  });

  it("applies a changed tolerance to the marks", async () => {
    renderSection();
    await userEvent.type(screen.getByLabelText("EV 9 error"), "0.7");

    await userEvent.clear(screen.getByLabelText("Tolerance ±"));
    await userEvent.type(screen.getByLabelText("Tolerance ±"), "1");

    expect(latest.tolerance).toBe(1);
    expect(screen.getByTitle("Within tolerance")).toBeInTheDocument();
  });

  it("restores the last valid tolerance when left empty", async () => {
    renderSection();

    await userEvent.clear(screen.getByLabelText("Tolerance ±"));
    await userEvent.tab();

    expect(screen.getByLabelText("Tolerance ±")).toHaveValue(0.5);
  });

  it("keeps separate readings for each set", async () => {
    renderSection();
    await userEvent.type(screen.getByLabelText("EV 9 error"), "0.2");

    await userEvent.click(screen.getByText("+ Add set"));

    expect(screen.getByLabelText("Set name")).toHaveValue("Set 2");
    expect(screen.getByLabelText("EV 9 error")).toHaveValue(null);

    await userEvent.click(screen.getByRole("button", { name: "Set 1" }));
    expect(screen.getByLabelText("EV 9 error")).toHaveValue(0.2);
  });

  it("asks before deleting a set that has data", async () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(false);
    renderSection();
    await userEvent.click(screen.getByText("+ Add set"));
    await userEvent.type(screen.getByLabelText("EV 9 error"), "0.2");

    await userEvent.click(screen.getByText("Delete set"));
    expect(latest.sets).toHaveLength(2);

    confirm.mockReturnValue(true);
    await userEvent.click(screen.getByText("Delete set"));
    expect(latest.sets).toHaveLength(1);
  });

  it("doesn't offer to delete the only set", () => {
    renderSection();
    expect(screen.queryByText("Delete set")).not.toBeInTheDocument();
  });

  it("adds an EV in order", async () => {
    renderSection();

    await userEvent.type(screen.getByLabelText("New EV"), "10{enter}");

    expect(latest.sets[0].readings.map((r) => r.ev)).toEqual([9, 10, 12, 15]);
  });

  it("moves from the last before field to the first after field on Enter", async () => {
    renderSection({ showBefore: true });

    await userEvent.type(screen.getByLabelText("EV 15 before error"), "0.1{enter}");

    expect(screen.getByLabelText("EV 9 after error")).toHaveFocus();
  });
});
