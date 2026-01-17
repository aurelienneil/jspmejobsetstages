// app/api/users/test/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/infrastructure/firebase/config";
import { doc, getDoc, setDoc, Timestamp } from "firebase/firestore";
import { getToken } from "next-auth/jwt";

// ================= Helper =================
async function getSession(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token || !token.uid) {
    throw new Error("Non authentifié");
  }
  return token;
}

// ================= GET =================
// Récupère les scores et la date du dernier test de l’utilisateur
export async function GET(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return NextResponse.json(
        { error: "Utilisateur introuvable" },
        { status: 404 }
      );
    }

    const userData = userSnap.data();
    return NextResponse.json(
      {
        intelligenceScores: userData.intelligenceScores || null,
        lastTestDate: userData.lastTestDate?.toDate
          ? userData.lastTestDate.toDate()
          : null,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error("GET /api/users/test error:", error);

    if (error.message.includes("Non authentifié")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ================= POST =================
// Enregistre un nouveau test si > 1 semaine depuis le dernier
export async function POST(req: NextRequest) {
  try {
    const token = await getSession(req);
    const userId = token.uid as string;

    const body = await req.json();
    const { scores } = body;

    if (!scores || typeof scores !== "object") {
      return NextResponse.json(
        { error: "Scores invalides" },
        { status: 400 }
      );
    }

    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const userData = userSnap.data();
      const lastTestDate = userData.lastTestDate?.toDate
        ? userData.lastTestDate.toDate()
        : null;

      if (lastTestDate) {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        if (lastTestDate > oneWeekAgo) {
          return NextResponse.json(
            {
              error:
                "Vous avez déjà passé un test il y a moins d'une semaine.",
              lastTestDate,
            },
            { status: 403 }
          );
        }
      }
    }

    // Mise à jour du profil utilisateur
    await setDoc(
      userRef,
      {
        intelligenceScores: scores,
        lastTestDate: Timestamp.now(),
      },
      { merge: true }
    );

    return NextResponse.json(
      { message: "Test enregistré avec succès" },
      { status: 201 }
    );
  } catch (err: unknown) {
    const error = err as Error;
    console.error("POST /api/users/test error:", error);

    if (error.message.includes("Non authentifié")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
