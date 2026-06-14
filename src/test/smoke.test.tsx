import { render, screen } from "@testing-library/react";

describe("smoke", () => {
  it("renders a basic element", () => {
    render(<div>Hello, TaskFlow</div>);
    expect(screen.getByText("Hello, TaskFlow")).toBeInTheDocument();
  });
});
