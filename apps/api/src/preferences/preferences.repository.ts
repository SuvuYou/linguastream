import { Injectable } from "@nestjs/common";
import type { UserPreferences } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { applyChange, preferencesOf, type PreferencesChange } from "./preferences";

@Injectable()
export class PreferencesRepository {
  async read(userId: string): Promise<UserPreferences> {
    const user = await db.user.findUnique({ where: { id: userId }, select: { preferences: true } });
    return preferencesOf(user?.preferences);
  }

  async update(userId: string, change: PreferencesChange): Promise<UserPreferences> {
    return db.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { preferences: true } });
      const next = applyChange(preferencesOf(user?.preferences), change);
      await tx.user.update({ where: { id: userId }, data: { preferences: next } });
      return next;
    });
  }
}
