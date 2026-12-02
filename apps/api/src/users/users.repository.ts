import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";

const PROFILE = {
  id: true,
  email: true,
  displayName: true,
  nativeLanguage: true,
  learningLanguage: true,
  uiLanguage: true,
  placementRank: true,
  onboardedAt: true,
  isAdmin: true,
} as const;

export interface LanguageChange {
  learningLanguage?: string;
  nativeLanguage?: string;
  uiLanguage?: string;
}

@Injectable()
export class UsersRepository {
  async findIdByFirebaseUid(firebaseUid: string): Promise<string | null> {
    const user = await db.user.findUnique({ where: { firebaseUid }, select: { id: true } });
    return user?.id ?? null;
  }

  async findProfile(id: string) {
    return db.user.findUnique({ where: { id }, select: PROFILE });
  }

  async updateLanguages(id: string, change: LanguageChange) {
    return db.user.update({ where: { id }, data: change, select: PROFILE });
  }
}

export type UserProfile = NonNullable<Awaited<ReturnType<UsersRepository["findProfile"]>>>;
