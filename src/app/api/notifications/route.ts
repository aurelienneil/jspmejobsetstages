import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import { collection, query, where, getDocs, Timestamp } from "firebase/firestore";
import { getToken } from "next-auth/jwt";

interface Notification {
  id: string;
  userId: string;
  type: "CONNECTION_REQUEST" | "CONNECTION_ACCEPTED" | "CONNECTION_REJECTED" | "CONNECTION_DELETED";
  connectionId: string;
  message: string;
  createdAt: Timestamp;
}

// ================= Helper =================
async function getSession(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.uid) {
    throw new Error("Non authentifié");
  }
  return token;
}

// ================== GET ==================
export async function GET(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") as
      | "CONNECTION_REQUEST"
      | "CONNECTION_ACCEPTED"
      | "CONNECTION_REJECTED"
      | "CONNECTION_DELETED"
      | null;

    let notificationsQuery = query(
      collection(db, "notifications"),
      where("userId", "==", userId)
    );
    if (type) {
      notificationsQuery = query(notificationsQuery, where("type", "==", type));
    }

    const snapshot = await getDocs(notificationsQuery);
    const notifications = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
      createdAt: docSnap.data().createdAt?.toDate
        ? docSnap.data().createdAt.toDate()
        : new Date(),
    })) as Notification[];

    return NextResponse.json({ notifications }, { status: 200 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}