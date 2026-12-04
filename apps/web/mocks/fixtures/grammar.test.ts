import { LineGrammar } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { mockLineGrammar } from "./grammar";

describe("grammar mock", () => {
  it("matches the contract", () => {
    expect(LineGrammar.parse(mockLineGrammar(3))).toEqual(mockLineGrammar(3));
  });
});
