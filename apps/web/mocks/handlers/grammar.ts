import { getLineGrammarRoute } from "@linguastream/contracts";
import { mockLineGrammar } from "../fixtures/grammar";
import { mockRoute } from "../mockRoute";

export const grammarHandlers = [mockRoute(getLineGrammarRoute, ({ params }) => mockLineGrammar(Number(params.index)))];
