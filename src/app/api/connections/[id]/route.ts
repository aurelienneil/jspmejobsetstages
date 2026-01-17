import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import { doc, getDoc, updateDoc, deleteDoc, setDoc, Timestamp } from "firebase/firestore";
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
  if (!token?.uid) {
    throw new Error("Non authentifié");
  }
  return token; // contient uid et éventuellement role
}

// ================== PATCH ==================
export async function PATCH(
  req: NextRequest,
context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const body = await req.json();
    const { action } = body;

    if (!["accept", "reject"].includes(action)) {
      return NextResponse.json({ error: "Action invalide" }, { status: 400 });
    }

    const connectionRef = doc(db, "connections", id);
    const connectionDoc = await getDoc(connectionRef);

    if (!connectionDoc.exists()) {
      return NextResponse.json({ error: "Connexion introuvable" }, { status: 404 });
    }

    const connection = connectionDoc.data() as Connection;

    // Seul le destinataire peut accepter/rejeter
    if (connection.recipientId !== userId) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    if (connection.status !== "PENDING") {
      return NextResponse.json({ error: "Connexion déjà traitée" }, { status: 400 });
    }

    await updateDoc(connectionRef, {
      status: action === "accept" ? "ACCEPTED" : "REJECTED",
      updatedAt: Timestamp.now(),
    });

    if (action === "accept") {
      // Mettre à jour les listes connections/following des utilisateurs
      const requesterRef = doc(db, "users", connection.requesterId);
      const recipientRef = doc(db, "users", connection.recipientId);

      const requesterDoc = await getDoc(requesterRef);
      const recipientDoc = await getDoc(recipientRef);

      const requesterConnections = Array.isArray(requesterDoc.data()?.connections)
        ? requesterDoc.data()?.connections
        : [];
      const recipientConnections = Array.isArray(recipientDoc.data()?.connections)
        ? recipientDoc.data()?.connections
        : [];
      const recipientFollowing = Array.isArray(recipientDoc.data()?.following)
        ? recipientDoc.data()?.following
        : [];

      await updateDoc(requesterRef, {
        connections: [...requesterConnections, connection],
      });
      await updateDoc(recipientRef, {
        connections: [...recipientConnections, connection],
        following: [...recipientFollowing, connection.requesterId],
      });
    }

    // Notification pour le demandeur
    await setDoc(doc(db, "notifications", `${id}_${action}`), {
      userId: connection.requesterId,
      type: action === "accept" ? "CONNECTION_ACCEPTED" : "CONNECTION_REJECTED",
      connectionId: id,
      message: `Votre demande de connexion avec ${userId} a été ${action === "accept" ? "acceptée" : "rejetée"}`,
      createdAt: Timestamp.now(),
    });

    return NextResponse.json(
      { message: `Connexion ${action === "accept" ? "acceptée" : "rejetée"}` },
      { status: 200 }
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ================== DELETE ==================
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
      const { id } = await context.params;
    const token = await getSession(req);
    const userId = token.uid as string;
    const role = token.role as string | undefined;

    const connectionRef = doc(db, "connections", id);
    const connectionDoc = await getDoc(connectionRef);

    if (!connectionDoc.exists()) {
      return NextResponse.json({ error: "Connexion introuvable" }, { status: 404 });
    }

    const connection = connectionDoc.data() as Connection;

    // Seul le requester, recipient ou admin peut supprimer
    if (
      connection.requesterId !== userId &&
      connection.recipientId !== userId &&
      role !== "ADMIN"
    ) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    await deleteDoc(connectionRef);

    if (connection.status === "ACCEPTED") {
      const requesterRef = doc(db, "users", connection.requesterId);
      const recipientRef = doc(db, "users", connection.recipientId);

      const requesterDoc = await getDoc(requesterRef);
      const recipientDoc = await getDoc(recipientRef);

      const requesterConnections = Array.isArray(requesterDoc.data()?.connections)
        ? requesterDoc.data()?.connections.filter((c: Connection) => c.id !== id)
        : [];
      const recipientConnections = Array.isArray(recipientDoc.data()?.connections)
        ? recipientDoc.data()?.connections.filter((c: Connection) => c.id !== id)
        : [];
      const recipientFollowing = Array.isArray(recipientDoc.data()?.following)
        ? recipientDoc.data()?.following.filter((id: string) => id !== connection.requesterId)
        : [];

      await updateDoc(requesterRef, { connections: requesterConnections });
      await updateDoc(recipientRef, { connections: recipientConnections, following: recipientFollowing });
    }

    return NextResponse.json({ message: "Connexion supprimée" }, { status: 200 });
  } catch (err: unknown) {
    const error = err as Error;
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
