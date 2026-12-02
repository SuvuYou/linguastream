import {
  getCurrentUserRoute,
  updateUserRoute,
  type CurrentUser,
  type RequestBody,
} from "@linguastream/contracts";
import { mockUser } from "../fixtures/user";
import { mockRoute } from "../mockRoute";

let user: CurrentUser = { ...mockUser };

export function resetMockUser() {
  user = { ...mockUser };
}

export const userHandlers = [
  mockRoute(getCurrentUserRoute, () => user),
  mockRoute(updateUserRoute, ({ body }) => {
    const change = body as RequestBody<typeof updateUserRoute>;
    user = { ...user, ...change };
    return user;
  }),
];
