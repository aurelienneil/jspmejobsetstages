// app/api/auth/[...nextauth]/route.ts
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

// ─────────────────────────────
// Types étendus NextAuth
// ─────────────────────────────
declare module "next-auth" {
  interface User {
    uid: string;
    id: string;
    email?: string | null;
    name?: string | null;
    role?: string | null;
  }

  interface Session {
    user: {
      uid: string;
      id: string;
      email?: string | null;
      name?: string | null;
      role?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    email?: string | null;
    name?: string | null;
    role?: string | null;
    uid?: string;
  }
}

// ─────────────────────────────
// Handler
// ─────────────────────────────
const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "CustomUserDirect",
      credentials: {
        id: { label: "ID", type: "text" },
        email: { label: "Email", type: "text" },
        name: { label: "Name", type: "text" },
        role: { label: "Role", type: "text" },
      },

      async authorize(credentials) {
        console.log("[authorize] Credentials reçues:", credentials);

        if (!credentials?.id) {
          console.log("[authorize] ❌ Pas d'ID, refus");
          return null;
        }

        const user = {
          id: credentials.id,
          uid: credentials.id,
          email: credentials.email ?? null,
          name: credentials.name ?? null,
          role: credentials.role ?? null,
        };

        console.log("[authorize] ✅ User autorisé:", user);
        return user;
      },
    }),
  ],

  cookies: {
    sessionToken: {
      name: process.env.NODE_ENV === 'production' 
        ? '__Secure-next-auth.session-token'
        : 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: undefined,
      },
    },
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token, user, account }) {
      console.log("[jwt] Token avant:", token);
      console.log("[jwt] User reçu:", user);

      if (user) {
        token.id = user.id;
        token.uid = user.uid;
        token.email = user.email;
        token.name = user.name;
        token.role = user.role;
        console.log("[jwt] ✅ Token après mise à jour:", token);
      }

      return token;
    },

    async session({ session, token }) {
      console.log("[session] Token reçu:", token);
      console.log("[session] Session avant:", session);

      if (token) {
        session.user.id = token.id as string;
        session.user.uid = token.uid as string;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.role = token.role;
        console.log("[session] ✅ Session après mise à jour:", session);
      }

      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
  debug: true,
});

export { handler as GET, handler as POST };