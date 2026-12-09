import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Download, Info, MessageCircle, Music, Play } from "lucide-react";
import { radioAppDownloadUrl } from "@/lib/radio-supabase";

export const Route = createFileRoute("/bio")({
  head: () => ({
    meta: [
      { title: "Rádio Assembleia de Deus Marabá — Links" },
      { name: "description", content: "Louvores, pregações e a Palavra de Deus 24 horas por dia, onde você estiver." },
      { property: "og:title", content: "Rádio Assembleia de Deus Marabá" },
      { property: "og:description", content: "Louvores, pregações e a Palavra de Deus 24 horas por dia." },
    ],
  }),
  component: BioPage,
});

function BioPage() {
  return (
    <main className="min-h-screen bg-deep-gradient px-5 py-12 text-primary-foreground">
      <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="rounded-full bg-white/10 p-2 shadow-xl ring-1 ring-white/15">
          <img
            src="/logo-512.png"
            alt="Logo da Rádio Assembleia de Deus Marabá"
            className="h-28 w-28 rounded-full object-contain"
          />
        </div>

        <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1 text-xs font-bold tracking-widest">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          NO AR AGORA
        </span>

        <h1 className="mt-4 text-4xl font-extrabold leading-tight">
          Rádio <span className="text-amber-400">Assembleia</span> de Deus Marabá
        </h1>
        <p className="mt-2 inline-flex items-center gap-1 text-sm text-white/80">
          Assembléia de Deus Marabá <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="Verificado" className="h-4 w-4 shrink-0"><path fill="#1689ff" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m16 9-5.5 5.5L8 12" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </p>
        <p className="mt-4 text-white/80">
          Louvores, pregações e a Palavra de Deus 24 horas por dia, onde você estiver.
        </p>

        <Link
          to="/"
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-amber-400 py-4 text-lg font-bold text-slate-950 shadow-lg transition-transform hover:scale-[1.02]"
        >
          <Play className="h-6 w-6 fill-current" /> Ouvir ao vivo
        </Link>

        <div className="mt-4 flex w-full flex-col gap-3">
          <a href="/?pedido=1" className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 font-bold text-slate-900 transition-transform hover:scale-[1.02]">
            <Music className="h-5 w-5 text-amber-500" /> Pedir música
          </a>
          <Link to="/#programacao" className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 font-bold text-slate-900 transition-transform hover:scale-[1.02]">
            <CalendarDays className="h-5 w-5 text-amber-500" /> Programação
          </Link>
          <Link to="/sobre" className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 font-bold text-slate-900 transition-transform hover:scale-[1.02]">
            <Info className="h-5 w-5 text-amber-500" /> Sobre a rádio
          </Link>
          <a href={radioAppDownloadUrl()} download="Radio-Assembleia-de-Deus-Maraba.apk" className="flex items-center justify-center gap-3 rounded-2xl bg-amber-400 px-5 py-4 font-extrabold text-slate-950 shadow-lg transition-transform hover:scale-[1.02]">
            <Download className="h-5 w-5" /> Baixe o Aplicativo Da Nossa Rádio
          </a>
          <a href="https://wa.me/559491045646" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-3 rounded-2xl bg-[#25D366] px-5 py-4 font-bold text-white transition-transform hover:scale-[1.02]">
            <MessageCircle className="h-5 w-5" /> WhatsApp
          </a>
        </div>

        <div className="mt-10 h-1 w-24 rounded-full bg-amber-400" />
        <footer className="mt-6 text-xs text-white/60">
          © {new Date().getFullYear()} Rádio Assembleia de Deus Marabá
          <p className="mt-1">Desenvolvido por <a href="https://www.instagram.com/_davhz.xn/" target="_blank" rel="noreferrer" className="font-semibold text-white/80 hover:text-white">by _davhz.xn</a></p>
        </footer>
      </div>
    </main>
  );
}
