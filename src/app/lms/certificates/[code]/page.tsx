import { notFound } from "next/navigation";
import { findIssuedCertificate } from "@/features/lms/server/issued-certificates";
import { LmsCertificateView } from "@/features/lms/components/LmsCertificateView";

export const dynamic = "force-dynamic";

export default async function LmsCertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await findIssuedCertificate(code);
  if (!cert) notFound();
  const { userId: _userId, ...publicFields } = cert;
  return <LmsCertificateView cert={{ ...publicFields, issuedAt: cert.issuedAt.toISOString() }} />;
}
