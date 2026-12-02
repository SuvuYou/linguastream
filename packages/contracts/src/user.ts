import { z } from "zod";
import { defineRoute } from "./route.js";

/** v1 language values (D-057, change 042): German is the only learning language, so it never equals the native one; the interface is English. */
export const LearningLanguage = z.enum(["de"]);
export const NativeLanguage = z.enum(["en", "uk"]);
export const UiLanguage = z.enum(["en"]);

export const CurrentUser = z.object({
  id: z.string(),
  email: z.email(),
  display_name: z.string().nullable(),
  native_language: z.string(),
  learning_language: z.string(),
  ui_language: z.string(),
  placement_rank: z.number().int().nonnegative().nullable(),
    onboarded: z.boolean(),
  is_admin: z.boolean(),
});

export type CurrentUser = z.infer<typeof CurrentUser>;

export const getCurrentUserRoute = defineRoute({
  method: "GET",
  path: "/api/user",
  response: CurrentUser,
});

export const UpdateUser = z
  .strictObject({
    learning_language: LearningLanguage.optional(),
    native_language: NativeLanguage.optional(),
    ui_language: UiLanguage.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: "Set at least one language" });

export type UpdateUser = z.infer<typeof UpdateUser>;

export const updateUserRoute = defineRoute({
  method: "PATCH",
  path: "/api/user",
  body: UpdateUser,
  response: CurrentUser,
});
