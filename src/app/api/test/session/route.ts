import { getServerSession } from "next-auth";

export async function GET() {
  const session = await getServerSession();
  console.log("votre session actuelle esten mode" +process.env.NODE_ENV)
  console.log("SESSION PROD =>", session);
  return Response.json({ session });
}
