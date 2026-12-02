import type { CurrentUser } from "@linguastream/contracts";

export const mockUser: CurrentUser = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "learner@linguastream.test",
  display_name: "Test Learner",
  native_language: "uk",
  learning_language: "de",
  ui_language: "en",
  placement_rank: 1000,
  onboarded: true,
  is_admin: false,
};
