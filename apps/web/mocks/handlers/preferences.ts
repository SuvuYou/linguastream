import {
  DEFAULT_PREFERENCES,
  mergePreferences,
  getPreferencesRoute,
  updatePreferencesRoute,
  type RequestBody,
  type UserPreferences,
} from "@linguastream/contracts";
import { mockRoute } from "../mockRoute";

let preferences: UserPreferences = structuredClone(DEFAULT_PREFERENCES);

export function resetMockPreferences() {
  preferences = structuredClone(DEFAULT_PREFERENCES);
}

export const preferencesHandlers = [
  mockRoute(getPreferencesRoute, () => preferences),
  mockRoute(updatePreferencesRoute, ({ body }) => {
    preferences = mergePreferences(
      preferences,
      body as RequestBody<typeof updatePreferencesRoute>,
    );
    return preferences;
  }),
];
