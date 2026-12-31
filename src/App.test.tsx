import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

describe("App", () => {
  it("renders the heading", () => {
    render(<App />);
    expect(screen.getByText("Camera Test Report")).toBeInTheDocument();
  });

  it("hides the shutter section when manual shutter speeds is unticked", async () => {
    render(<App />);
    expect(screen.getByText("Shutter Speed Readings")).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText("Manual shutter speeds"));

    expect(screen.queryByText("Shutter Speed Readings")).not.toBeInTheDocument();
  });
});
