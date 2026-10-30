import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, Download, MessageCircle, Radio, Share2 } from "lucide-react";
import { radioAppDownloadUrl } from "@/lib/radio-supabase";

export const Route = createFileRoute("/compartilhar")({
  head: () => ({
    meta: [
      { title: "Compartilhe a Rádio Assembleia de Deus" },
      { name: "description", content: "Compartilhe o site da Rádio Assembleia de Deus e baixe o aplicativo oficial para Android." },
    ],
  }),
  component: CompartilharPage,
});

function CompartilharPage() {
  const [siteUrl, setSiteUrl] = useState("https://radio-assembleia-de-deus-tucuma.vercel.app/");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") setSiteUrl(window.location.origin + "/");
  }, []);

  const shareMessage = `🎙️📻 Ouça a Rádio Assembleia de Deus Tucumã!

Louvores, pregações e programação para acompanhar você onde estiver. 💛

Acesse e ouça ao vivo: ${siteUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const copyLink = async () => {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError("Não foi possível copiar automaticamente. Selecione o link e copie manualmente.");
    }
  };

  return (
    <main className="min-h-screen bg-deep-gradient px-4 py-8 text-primary-foreground sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/10">
          <ArrowLeft className="h-4 w-4" /> Voltar para a rádio
        </Link>

        <header className="mt-8 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-400 text-slate-950 shadow-xl">
            <Share2 className="h-10 w-10" />
          </div>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.25em] text-amber-300">Espalhe essa mensagem</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">Compartilhe a Rádio</h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/75 sm:text-base">
            Convide amigos e familiares para ouvir louvores, pregações e nossa programação. É só copiar o link ou compartilhar pelo WhatsApp.
          </p>
        </header>

        <section className="mt-5 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-xl backdrop-blur sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300"><Download className="h-6 w-6" /></div>
            <div><h2 className="text-lg font-extrabold">Aplicativo para Android</h2><p className="text-sm text-white/65">Baixe e instale no seu próprio celular.</p></div>
          </div>
          <p className="mt-4 text-sm leading-6 text-white/75">O download é individual: cada pessoa pode baixar o aplicativo para o próprio aparelho. Somente administradores podem publicar ou substituir o arquivo APK no painel administrativo.</p>
          <a href={radioAppDownloadUrl()} download="Radio-Assembleia-de-Deus-Tucuma.apk" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3.5 font-extrabold text-slate-950 transition hover:bg-amber-100">
            <Download className="h-5 w-5" /> Baixar aplicativo da rádio
          </a>
          <p className="mt-3 text-xs leading-5 text-white/55">Se o Android pedir autorização para instalar apps baixados, confira se o arquivo veio do site oficial antes de continuar.</p>
        </section>

        <section className="mt-8 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-xl backdrop-blur sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300"><Radio className="h-6 w-6" /></div>
            <div><h2 className="text-lg font-extrabold">Link oficial da rádio</h2><p className="text-sm text-white/65">Copie e envie para quem quiser.</p></div>
          </div>
          <label htmlFor="radio-share-link" className="mt-5 block text-sm font-semibold text-white/80">Endereço do site</label>
          <input id="radio-share-link" readOnly value={siteUrl} onFocus={(event) => event.currentTarget.select()} className="mt-2 w-full rounded-xl border border-white/15 bg-slate-950/50 px-4 py-3 text-sm text-white outline-none focus:border-amber-400" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={copyLink} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 font-extrabold text-slate-950 transition hover:bg-amber-300">
              {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              {copied ? "Link copiado!" : "Copiar link"}
            </button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 font-extrabold text-white transition hover:bg-[#1fb95a]">
              <MessageCircle className="h-5 w-5" /> Enviar pelo WhatsApp
            </a>
          </div>
          {copyError && <p role="alert" className="mt-3 text-sm text-amber-200">{copyError}</p>}
        </section>

        <footer className="mt-8 text-center text-xs text-white/55">
          © {new Date().getFullYear()} Rádio Assembleia de Deus Tucumã
          <p className="mt-1">Compartilhe com carinho e ajude mais pessoas a ouvir a rádio.</p>
        </footer>
      </div>
    </main>
  );
}
