import "server-only";
import { createCanvas } from "@napi-rs/canvas";

export function certificatePdf(certificate: {
  code: string; recipientName: string; courseTitle: string; issuedAt: Date; trackSlug: string | null;
}, verificationUrl: string) {
  const width = 1584;
  const height = 1120;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#FAF6F0";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#261A15";
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, width - 64, height - 64);
  ctx.strokeStyle = "#F97316";
  ctx.lineWidth = 2;
  ctx.strokeRect(49, 49, width - 98, height - 98);
  ctx.textAlign = "center";
  function write(text: string, y: number, font: string, color = "#261A15") {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, width / 2, y, width - 190);
  }
  write("AI BOOTCAMP", 160, "bold 32px sans-serif", "#9B3A13");
  write(certificate.trackSlug ? "Exam Preparation Certificate" : "Certificate of Completion", 285, "74px serif");
  write("Awarded to", 410, "28px sans-serif");
  write(certificate.recipientName, 531, "83px serif");
  write(certificate.courseTitle, 678, "bold 43px sans-serif");
  write(new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(certificate.issuedAt), 800, "28px sans-serif");
  write(certificate.code, 926, "24px monospace");
  write(verificationUrl, 981, "22px sans-serif", "#9B3A13");
  const image = canvas.toBuffer("image/jpeg");

  const pageContent = "q 792 0 0 560 0 0 cm /Certificate Do Q\n";
  const uri = verificationUrl.replace(/[\\()]/g, "\\$&").replace(/[\r\n]/g, "");
  const objects = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Count 1 /Kids [3 0 R] >>"),
    Buffer.from("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 560] /Resources << /XObject << /Certificate 4 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>"),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`), image, Buffer.from("\nendstream")]),
    Buffer.from(`<< /Length ${Buffer.byteLength(pageContent)} >>\nstream\n${pageContent}endstream`),
    Buffer.from(`<< /Type /Annot /Subtype /Link /Rect [48 58 744 85] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`),
  ];
  const parts = [Buffer.from("%PDF-1.4\n%âãÏÓ\n", "latin1")];
  let size = parts[0].length;
  const offsets = ["0000000000 65535 f \n"];
  for (const [index, object] of objects.entries()) {
    offsets.push(`${String(size).padStart(10, "0")} 00000 n \n`);
    const part = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), object, Buffer.from("\nendobj\n")]);
    parts.push(part);
    size += part.length;
  }
  parts.push(Buffer.from(`xref\n0 ${offsets.length}\n${offsets.join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${size}\n%%EOF\n`));
  return Buffer.concat(parts);
}
