import { findIssuedCertificate } from "@/features/lms/server/issued-certificates";
import { certificatePdf } from "@/features/lms/server/certificate-pdf";
import { lmsLinks } from "@/features/lms/links";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const certificate = await findIssuedCertificate(code);
  if (!certificate) return Response.json({ error: "Certificate not found." }, { status: 404 });
  const url = new URL(lmsLinks.verification(code), req.url).href;
  return new Response(Uint8Array.from(certificatePdf(certificate, url)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${code}.pdf"` },
  });
}
