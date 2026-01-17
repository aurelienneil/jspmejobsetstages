import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import { getToken } from "next-auth/jwt";

interface Connection {
  id: string;
  requesterId: string;
  recipientId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ================= Helper =================
async function getSession(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || !token.uid) {
    throw new Error("Non authentifié"+token?.uid);
  }
  return token; // contient id et role
}

// ================== POST ==================
export async function POST(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const body = await req.json();
    const { recipientId } = body;
    if (!recipientId || recipientId === userId) {
      return NextResponse.json(
        { error: "Destinataire invalide" },
        { status: 400 }
      );
    }

    const recipientDoc = await getDoc(doc(db, "users", recipientId));
    if (!recipientDoc.exists()) {
      return NextResponse.json(
        { error: "Utilisateur introuvable" },
        { status: 404 }
      );
    }

    const existingQuery = query(
      collection(db, "connections"),
      where("requesterId", "in", [userId, recipientId]),
      where("recipientId", "in", [userId, recipientId])
    );
    const existingConnections = await getDocs(existingQuery);
    if (!existingConnections.empty) {
      return NextResponse.json(
        { error: "Connexion déjà existante ou en attente" },
        { status: 409 }
      );
    }

    const connectionId = `${userId}_${recipientId}_${Date.now()}`;
    const connection: Connection = {
      id: connectionId,
      requesterId: userId,
      recipientId,
      status: "PENDING",
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    };
    await setDoc(doc(db, "connections", connectionId), connection);

    // Ajouter à following
    const userRef = doc(db, "users", userId);
    const userDocSnap = await getDoc(userRef);
    const following = Array.isArray(userDocSnap.data()?.following)
      ? userDocSnap.data()?.following
      : [];
    if (!following.includes(recipientId)) {
      await updateDoc(userRef, { following: [...following, recipientId] });
    }

    // Notification destinataire
    await setDoc(doc(db, "notifications", `${connectionId}_recipient`), {
      userId: recipientId,
      type: "CONNECTION_REQUEST",
      connectionId,
      message: `Nouvelle demande de connexion de ${userId}`,
      createdAt: Timestamp.now(),
    });

    return NextResponse.json(
      { message: "Demande envoyée", connection },
      { status: 201 }
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ================== GET ==================
export async function GET(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as
      | "PENDING"
      | "ACCEPTED"
      | "REJECTED"
      | null;

    let connectionsQuery = query(
      collection(db, "connections"),
      where("recipientId", "==", userId)
    );
    if (status) {
      connectionsQuery = query(connectionsQuery, where("status", "==", status));
    }

    const snapshot = await getDocs(connectionsQuery);
    const connections = snapshot.docs.map((docSnap) => ({
      ...docSnap.data(),
      createdAt: docSnap.data().createdAt?.toDate
        ? docSnap.data().createdAt.toDate()
        : new Date(),
      updatedAt: docSnap.data().updatedAt?.toDate
        ? docSnap.data().updatedAt.toDate()
        : new Date(),
    })) as Connection[];

    return NextResponse.json({ connections }, { status: 200 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
