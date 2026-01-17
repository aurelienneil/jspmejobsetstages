import { db } from "@/infrastructure/firebase/admin";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { content, senderId, conversationId } = await req.json();

  if (!content || !senderId || !conversationId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const convoRef = db.collection("conversations").doc(conversationId);
  const newMsgRef = convoRef.collection("messages").doc();

  const newMessage = {
    id: newMsgRef.id,
    content,
    senderId,
    createdAt: new Date(),
  };

  await newMsgRef.set(newMessage);

  return NextResponse.json(newMessage);
}
