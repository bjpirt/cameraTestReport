import { jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TestSelector } from "./TestSelector";
import type { TestType } from "../types/TestType";

describe("TestSelector", () => {
  it("ticks only the enabled tests", () => {
    render(<TestSelector enabledTests={["shutter"]} onChange={() => {}} />);

    expect(screen.getByLabelText("Manual shutter speeds")).toBeChecked();
    expect(screen.getByLabelText("Auto exposure")).not.toBeChecked();
    expect(screen.getByLabelText("Light meter")).not.toBeChecked();
  });

  it("adds a test in report order when ticked", async () => {
    const onChange = jest.fn<(tests: TestType[]) => void>();
    render(<TestSelector enabledTests={["lightMeter"]} onChange={onChange} />);

    await userEvent.click(screen.getByLabelText("Manual shutter speeds"));

    expect(onChange).toHaveBeenCalledWith(["shutter", "lightMeter"]);
  });

  it("removes a test when unticked", async () => {
    const onChange = jest.fn<(tests: TestType[]) => void>();
    render(<TestSelector enabledTests={["shutter", "autoExposure"]} onChange={onChange} />);

    await userEvent.click(screen.getByLabelText("Manual shutter speeds"));

    expect(onChange).toHaveBeenCalledWith(["autoExposure"]);
  });
});
