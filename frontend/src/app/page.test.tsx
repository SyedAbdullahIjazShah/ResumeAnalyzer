import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

import Home from "./page";

describe("Home page", () => {
  it("renders the product title and primary actions", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { name: /AI Resume Analyzer/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open dashboard/i })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: /Create account/i })).toHaveAttribute(
      "href",
      "/auth",
    );
  });
});
