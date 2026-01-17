import { db } from "@/infrastructure/firebase/admin";
import { NextResponse } from "next/server";
export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
    const { id } = await context.params;

  const convoRef = db.collection("conversations").doc(id);
  await convoRef.update({ blockedBy: null });

  return NextResponse.json({ success: true });
}
