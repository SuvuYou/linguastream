import { getUsageRoute } from "@linguastream/contracts";
import { mockUsage } from "../fixtures/usage";
import { mockRoute } from "../mockRoute";

export const usageHandlers = [mockRoute(getUsageRoute, mockUsage)];
