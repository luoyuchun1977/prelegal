import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { LoginForm } from "./LoginForm";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const html = renderToStaticMarkup(createElement(LoginForm));

test("asks for an email and password", () => {
  expect(html).toContain('type="email"');
  expect(html).toContain('type="password"');
});

test("accepts any input and submits none of it", () => {
  expect(html).toMatch(/novalidate/i);
  expect(html).not.toContain("required");
  expect(html).not.toContain("name=");
});

test("submitting enters the platform", () => {
  const preventDefault = vi.fn();
  const form = LoginForm().props.children;
  form.props.onSubmit({ preventDefault });
  expect(preventDefault).toHaveBeenCalled();
  expect(push).toHaveBeenCalledWith("/platform/");
});

test("says sign-in is not active", () => {
  expect(html).toContain("Sign-in isn’t active yet");
});
