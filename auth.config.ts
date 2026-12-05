import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

const providers: NextAuthConfig["providers"] = [
  Credentials({
    id: "admin-credentials",
    name: "Admin Login",
    credentials: {
      username: {
        label: "Username",
        type: "text",
        placeholder: "admin",
      },
      password: {
        label: "Password",
        type: "password",
      },
    },
    async authorize(credentials) {
      const username =
        typeof credentials?.username === "string"
          ? credentials.username.trim()
          : "";
      const password =
        typeof credentials?.password === "string" ? credentials.password : "";

      if (username !== "admin" || password !== "admin") {
        return null;
      }

      return {
        id: "000000000000000000000002",
        email: "admin@daystack.local",
        name: "Admin",
      };
    },
  }),
  Google({
    clientId: process.env.AUTH_GOOGLE_ID,
    clientSecret: process.env.AUTH_GOOGLE_SECRET,
  }),
];

if (process.env.NODE_ENV !== "production") {
  providers.push(
    Credentials({
      id: "dev-credentials",
      name: "Developer Mode",
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "dev@daystack.local",
        },
        name: {
          label: "Name",
          type: "text",
          placeholder: "DayStack Builder",
        },
      },
      async authorize(credentials) {
        if (process.env.NODE_ENV === "production") {
          return null;
        }
        const email =
          typeof credentials?.email === "string" && credentials.email.trim()
            ? credentials.email.trim().toLowerCase()
            : "dev@daystack.local";
        const name =
          typeof credentials?.name === "string" && credentials.name.trim()
            ? credentials.name.trim()
            : "DayStack Builder";

        return {
          id: "000000000000000000000001",
          email,
          name,
        };
      },
    })
  );
}

/**
 * Edge-compatible Auth.js v5 configuration shared between `middleware.ts` and `auth.ts`.
 */
export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers,
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.id === "string") {
        session.user.id = token.id;
      } else if (session.user && typeof token.sub === "string") {
        session.user.id = token.sub;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
