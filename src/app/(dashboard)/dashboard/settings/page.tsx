import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/learning/primitives";
import { PasswordSettingsForm } from "@/components/settings/PasswordSettingsForm";
import { Button } from "@/components/ui/Button";

export const metadata = { title: "Account Settings | AI Bootcamp" };

export default async function AccountSettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard/settings");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, password: true },
  });
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Account settings" />
      <section className="rounded-3xl border border-line bg-surface-elevated p-6 sm:p-8">
        <h2 className="font-serif text-2xl text-cream">Your account</h2>
        <p className="mt-2 break-all text-sm text-text-muted">{user.email}</p>
        <nav aria-label="Account preferences" className="mt-5 flex flex-wrap gap-3">
          <Button href="/profile" variant="secondary" size="sm">Edit profile</Button>
          <Button href="/dashboard/settings/appearance" variant="secondary" size="sm">Appearance</Button>
          <Button href="/dashboard/settings/ai" variant="secondary" size="sm">AI access</Button>
        </nav>
      </section>
      <section className="editorial-card glow-tl space-y-4 rounded-3xl p-6 sm:p-8">
        <h2 className="font-serif text-2xl text-cream">Password</h2>
        {user.password ? (
          <>
            <p className="text-sm text-text-muted">Updating your password signs you out on all devices.</p>
            <PasswordSettingsForm />
          </>
        ) : (
          <p className="text-sm text-text-muted">You sign in with Google. Manage your password in your Google Account.</p>
        )}
      </section>
    </div>
  );
}
