import type { NextAuthOptions, Session } from "next-auth";
import { Prisma } from "@prisma/client";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
import { rateLimit } from "@/lib/rate-limit";

const googleId = process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.GOOGLE_CLIENT_SECRET;

export const googleSignInEnabled = Boolean(googleId && googleSecret);

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    ...(googleId && googleSecret
      ? [GoogleProvider({ clientId: googleId, clientSecret: googleSecret })]
      : []),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing email or password");
        }

        const parsed = loginSchema.safeParse({
          email: credentials.email,
          password: credentials.password,
        });

        if (!parsed.success) {
          throw new Error("Invalid email or password format");
        }

        const normalizedEmail = parsed.data.email.toLowerCase().trim();

        // Rate limit login attempts per email (max 10 attempts per 2 minutes)
        const limiter = await rateLimit(`login:${normalizedEmail}`, {
          limit: 10,
          windowMs: 2 * 60 * 1000,
        });

        if (!limiter.success) {
          throw new Error("Too many failed login attempts. Please try again in 2 minutes.");
        }

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!user || !user.password) {
          throw new Error("Invalid credentials");
        }

        let isValid = false;
        try {
          isValid = await bcrypt.compare(parsed.data.password, user.password);
        } catch {
          isValid = false;
        }

        // Support plain text development passwords and automatically upgrade them to bcrypt
        if (!isValid && !/^\$2[aby]\$/.test(user.password) && user.password === parsed.data.password) {
          isValid = true;
          try {
            const upgradedHash = await bcrypt.hash(parsed.data.password, 10);
            await prisma.user.updateMany({
              where: { id: user.id, password: user.password },
              data: { password: upgradedHash },
            });
          } catch {
            // non-fatal
          }
        }

        if (!isValid) {
          throw new Error("Invalid credentials");
        }

        // Reset rate limiter on successful authentication
        try {
          await prisma.rateLimitRecord.deleteMany({
            where: { key: `login:${normalizedEmail}` },
          });
        } catch {
          // ignore transient cleanup error
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          avatarUrl: user.avatarUrl,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;

      const googleProfile = profile as { email_verified?: boolean; email?: string; name?: string } | undefined;
      const email = googleProfile?.email?.trim().toLowerCase();
      if (!googleProfile?.email_verified || !email || !account.providerAccountId) return false;

      try {
        await prisma.user.upsert({
          where: { googleSubject: account.providerAccountId },
          update: {},
          create: {
            googleSubject: account.providerAccountId,
            email,
            name: googleProfile.name?.trim().slice(0, 60) || null,
            password: "",
          },
        });
        return true;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          // Concurrent first sign-ins can race. An email collision with a different
          // identity must never link or overwrite that account.
          const existing = await prisma.user.findUnique({
            where: { googleSubject: account.providerAccountId },
            select: { id: true },
          });
          return existing ? true : "/login?error=OAuthAccountNotLinked";
        }
        throw error;
      }
    },
    async jwt({ token, user, account }) {
      const googleSubject = account?.provider === "google" ? account.providerAccountId : null;
      const id = user?.id ?? token.id;
      if (!googleSubject && !id) return token;

      const fresh = await prisma.user.findUnique({
        where: googleSubject ? { googleSubject } : { id },
        select: { id: true, name: true, email: true, role: true, avatarUrl: true, sessionVersion: true },
      });
      const version = (user ? user.sessionVersion : token.sessionVersion) ?? 0;
      if (!fresh || (!googleSubject && version !== fresh.sessionVersion)) {
        return { id: "", role: "USER" };
      }

      return {
        id: fresh.id,
        sub: fresh.id,
        name: fresh.name,
        email: fresh.email,
        role: fresh.role,
        avatarUrl: fresh.avatarUrl,
        sessionVersion: fresh.sessionVersion,
      };
    },
    async session({ session, token }) {
      // NextAuth v4 accepts a null session at runtime.
      if (!token.id) return null as unknown as Session;
      session.user = {
        id: token.id,
        name: token.name,
        email: token.email,
        role: token.role,
        avatarUrl: token.avatarUrl,
      };
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
