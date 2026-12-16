import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LmsLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    const pathname = (await headers()).get("x-lms-return") ?? "/lms";
    const callback = /^\/lms(?:[/?]|$)/.test(pathname) ? pathname : "/lms";
    redirect(`/login?callbackUrl=${encodeURIComponent(callback)}`);
  }
  return children;
}
