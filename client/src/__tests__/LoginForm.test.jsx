import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginForm from "../components/LoginForm";

describe("LoginForm", () => {
  it("shows validation errors and does not submit when empty", async () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: /log in/i }));
    expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits trimmed credentials", async () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText(/email/i), "me@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "Passw0rd123");
    await userEvent.click(screen.getByRole("button", { name: /log in/i }));
    expect(onSubmit).toHaveBeenCalledWith({ email: "me@example.com", password: "Passw0rd123" });
  });

  it("renders a server error and disables the button while loading", () => {
    render(<LoginForm onSubmit={() => {}} loading error="Invalid email or password" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
