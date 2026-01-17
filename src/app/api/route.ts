import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest ) {
            // 🔹 Récupérer le rôle dans Firestore via SDK Admin

  return NextResponse.json({ message: "Hello, Firebase + Next.js fonctionne !" +process.env.NEXTAUTH_URL+"secret"+process.env.NEXTAUTH_SECRET  });
}
