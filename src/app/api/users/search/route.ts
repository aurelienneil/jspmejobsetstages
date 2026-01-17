import { db } from "@/infrastructure/firebase/admin";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "";
  const value = (searchParams.get("value") || "").trim().toLowerCase();

  if (!value) return NextResponse.json([]);

  let snapshot;

  if (type === "#") {
    // 📌 recherche exacte sur le téléphone
    snapshot = await db.collection("users")
      .where("phone", "==", value)
      .get();
  } else if (type === "+") {
    // 📌 recherche exacte sur l’email
    snapshot = await db.collection("users")
      .where("email", "==", value)
      .get();
  } else if (type === "@") {
    // 📌 recherche exacte ou auto-complétion sur pseudo
    snapshot = await db.collection("users")
      .where("pseudo", ">=", value)
      .where("pseudo", "<=", value + "\uf8ff")
      .get();
  } else if (type === "name") {
    snapshot = await db.collection("users")
      .where("firstName", ">=", value)
      .where("firstName", "<=", value + "\uf8ff")
      .get();
  } else if (type === "skill") {
    snapshot = await db.collection("users")
      .where("skills", "array-contains", value)
      .get();
  } else {
    // fallback : recherche dans un champ indexé "searchKeywords"
    snapshot = await db.collection("users")
      .where("searchKeywords", "array-contains", value)
      .get();
  }

  const users = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return NextResponse.json(users);
}
