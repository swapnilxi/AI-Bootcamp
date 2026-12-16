import { FileText, ExternalLink, Download } from "lucide-react";
import { learningAssetUrl } from "@/lib/video";
import { secondary } from "./workspaceStyles";

export function LmsResourceFrame({ title, src }: { title: string; src: string }) {
  const safeSrc = learningAssetUrl(src);
  return safeSrc ? <iframe title={title} src={safeSrc} loading="lazy" className="h-[520px] w-full bg-white" /> : <p className="p-5 text-sm text-text-muted">This resource is unavailable.</p>;
}

export function LmsResourceViewer({ title, filename, sections, links = [] }: {
  title: string;
  filename: string;
  sections: { title: string; content: string }[];
  links?: { title: string; href: string }[];
}) {
  const document = `# ${title}\n\n${sections.map((section) => `## ${section.title}\n\n${section.content}`).join("\n\n")}\n`;
  return <div className="space-y-4 rounded-xl border border-cream/15 bg-[#0E0D0C] p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-serif text-xl text-cream"><FileText className="h-4 w-4 text-orange" />{title}</h3>
      <a className={secondary} href={`data:text/markdown;charset=utf-8,${encodeURIComponent(document.toWellFormed())}`} download={filename}><Download className="h-4 w-4" />Download briefing</a></div>
    {sections.filter((section) => section.content.trim()).map((section) => <section key={section.title} className="space-y-2"><h4 className="text-xs font-semibold uppercase tracking-widest text-orange">{section.title}</h4><p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-muted">{section.content}</p></section>)}
    <div className="flex flex-wrap gap-3">{links.filter((link) => /^https?:\/\//i.test(link.href)).map((link) => <a href={link.href} key={link.href} className={secondary} target="_blank" rel="noreferrer">{link.title}<ExternalLink className="h-4 w-4" /></a>)}</div>
  </div>;
}
