import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Smartphone, Apple, MessageCircle, Share2 } from "lucide-react";
import { radioAppDownloadUrl } from "@/lib/radio-supabase";

export const Route = createFileRoute("/dowloads")({
  head: () => ({
    meta: [
      { title: "Baixar aplicativo | Rádio Assembleia de Deus Tucumã" },
      { name: "description", content: "Baixe o aplicativo oficial da Rádio Assembleia de Deus Tucumã para Android." },
    ],
  }),
  component: DownloadsPage,
});

function DownloadsPage() {
  return (
    <main className="min-h-screen bg-deep-gradient px-4 py-8 text-primary-foreground sm:px-6 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col">
        <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" /> Voltar para a rádio
        </Link>

        <header className="mt-12 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-400 text-slate-950 shadow-xl">
            <Smartphone className="h-10 w-10" />
          </div>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.25em] text-amber-300">Aplicativo oficial</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Baixe nosso aplicativo</h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/75 sm:text-base">
            Leve a Rádio Assembleia de Deus Tucumã com você e acompanhe louvores, pregações e nossa programação pelo celular.
          </p>
        </header>

        <section className="mt-9 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-xl backdrop-blur sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
              <Download className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">Aplicativo para Android</h2>
              <p className="text-sm text-white/65">Versão oficial disponibilizada pela rádio.</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-6 text-white/75">
            Toque no botão abaixo para baixar o arquivo de instalação. Após o download, abra o arquivo APK no seu aparelho Android e siga as instruções exibidas.
          </p>
          <a href={radioAppDownloadUrl()} download="Radio-Assembleia-de-Deus-Tucuma.apk" className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-4 font-extrabold text-slate-950 transition hover:bg-amber-300">
            <Download className="h-5 w-5" /> Baixar aplicativo da rádio
          </a>
          <p className="mt-4 text-xs leading-5 text-white/55">
            Se o Android solicitar autorização para instalar aplicativos de outras fontes, confirme que o arquivo foi baixado deste endereço oficial antes de prosseguir.
          </p>
        </section>

        <section className="mt-5 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-xl backdrop-blur sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
              <Apple className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">Aplicativo para iPhone / iOS</h2>
              <p className="text-sm text-white/65">Em desenvolvimento.</p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-amber-300/25 bg-amber-300/10 px-4 py-4">
            <p className="text-sm leading-6 text-white/80">Estamos preparando uma versão para iPhone. Em breve você poderá baixar o aplicativo para iOS.</p>
            <span className="shrink-0 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-slate-950">Em breve</span>
          </div>
        </section>
        <section className="mt-5 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-xl backdrop-blur sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-200">
              <Share2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold">Compartilhe esta página</h2>
              <p className="text-sm text-white/65">Envie o link para seus amigos baixarem o aplicativo.</p>
            </div>
          </div>
          <a href="https://www.radio-ass-de-deus-tuc.com.br/dowloads" target="_blank" rel="noopener noreferrer" className="mt-4 block break-all rounded-xl border border-white/15 bg-black/10 p-3 text-sm font-semibold text-white underline">https://www.radio-ass-de-deus-tuc.com.br/dowloads</a>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { void navigator.clipboard?.writeText("https://www.radio-ass-de-deus-tuc.com.br/dowloads").then(() => window.alert("Link da página de downloads copiado!"), () => window.alert("Não foi possível copiar automaticamente. Selecione e copie o link acima.")); }} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950">Copiar link</button>
            <a href="https://wa.me/?text=Baixe%20o%20aplicativo%20da%20R%C3%A1dio%20Assembleia%20de%20Deus%20Tucum%C3%A3%3A%20https%3A%2F%2Fwww.radio-ass-de-deus-tuc.com.br%2Fdowloads" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" /> Mandar pelo WhatsApp</a>
            <button type="button" onClick={() => { if (navigator.share) void navigator.share({ title: "Aplicativo da Rádio Assembleia de Deus Tucumã", text: "Baixe o aplicativo da nossa rádio.", url: "https://www.radio-ass-de-deus-tuc.com.br/dowloads" }).catch(() => {}); else void navigator.clipboard?.writeText("https://www.radio-ass-de-deus-tuc.com.br/dowloads"); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white"><Share2 className="h-4 w-4" /> Compartilhar</button>
          </div>
        </section>
        <p className="mt-8 text-center text-xs text-white/55">© {new Date().getFullYear()} Rádio Assembleia de Deus Tucumã</p>
      </div>
    </main>
  );
}
