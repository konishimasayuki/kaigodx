"use client";

export default function PrintBar({ title }: { title: string }) {
  return (
    <div className="print:hidden sticky top-0 z-10 bg-slate-800 text-white">
      <div className="max-w-[210mm] mx-auto flex items-center gap-3 px-4 py-2.5">
        <p className="text-sm font-semibold flex-1 truncate">{title}</p>
        <p className="hidden md:block text-xs text-white/60">印刷画面で「PDFとして保存」を選ぶとPDFになります</p>
        <button onClick={() => window.print()} className="rounded-lg bg-white text-slate-800 px-4 py-1.5 text-sm font-bold">
          印刷・PDF保存
        </button>
        <button onClick={() => window.close()} className="rounded-lg border border-white/30 px-3 py-1.5 text-sm">
          閉じる
        </button>
      </div>
    </div>
  );
}
