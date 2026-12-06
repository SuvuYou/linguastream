import { cookies } from "next/headers";
import { adminAuth } from "@/lib/initializations/firebase/firebase-admin";
import { db, type User } from "@linguastream/db";

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) return null;

  try {
    const decoded = await adminAuth.verifySessionCookie(token, false);
    const user = await db.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });
    return user;
  } catch {
    return null;
  }
}
