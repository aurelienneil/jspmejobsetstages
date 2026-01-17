import { db } from "@/infrastructure/firebase/admin";
import { NextResponse } from "next/server";


export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) return NextResponse.json([], { status: 400 });

  const snapshot = await db
    .collection("conversations")
    .where("participants", "array-contains", userId)
    .get();

  const convos = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  return NextResponse.json(convos);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { participants } = body;

  if (!participants || participants.length < 2) {
    return NextResponse.json({ error: "Invalid participants" }, { status: 400 });
  }

  const newConvoRef = db.collection("conversations").doc();

  const newConvo = {
    participants,
    messages: [],
    blockedBy: null,
    createdAt: new Date(),
  };

  await newConvoRef.set(newConvo);

  return NextResponse.json({ id: newConvoRef.id, ...newConvo });
}
