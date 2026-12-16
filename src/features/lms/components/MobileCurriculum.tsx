"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { Layers, X } from "lucide-react";

export function MobileCurriculum({ title, children }: { title: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const id = useId();
  return <>
    <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/20 px-4 text-xs font-semibold text-cream transition-colors hover:bg-cream/10 focus-visible:outline-orange lg:hidden"
      onClick={() => { dialog.current?.showModal(); closeButton.current?.focus(); setOpen(true); }}>
      <Layers className="h-4 w-4 text-orange" />{title}
    </button>
    <dialog ref={dialog} id={id} aria-label={title} data-lenis-prevent
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[82dvh] w-full max-w-none overflow-hidden rounded-t-3xl border border-cream/20 bg-black-raised p-5 text-cream backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onClose={() => { setOpen(false); trigger.current?.focus(); }}>
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-cream/15 pb-3">
        <h2 className="font-serif text-2xl text-cream">{title}</h2>
        <button ref={closeButton} type="button" aria-label="Close curriculum" onClick={() => dialog.current?.close()}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-cream/20 text-cream hover:bg-cream/10 focus-visible:outline-orange"><X className="h-4 w-4" /></button>
      </div>
      {open && <div className="max-h-[58dvh] overflow-y-auto overscroll-contain" data-lenis-prevent>{children(() => dialog.current?.close())}</div>}
    </dialog>
  </>;
}
