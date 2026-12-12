import { Option } from "effect";
import { expect, test } from "vitest";

import { AppRoute } from "../routes";

test("parses the index", () => {
  const route = Option.getOrThrow(AppRoute.parse("/"));
  expect(route._tag).toBe("Index");
});

test("parses /shader", () => {
  const route = Option.getOrThrow(AppRoute.parse("/shader"));
  expect(route._tag).toBe("Shader");
});

test("prints the shader route", () => {
  expect(AppRoute.print(AppRoute.Shader())).toBe("/shader");
});

test("falls back to not found", () => {
  const route = Option.getOrThrow(AppRoute.parse("/missing"));
  expect(route._tag).toBe("NotFound");
});
