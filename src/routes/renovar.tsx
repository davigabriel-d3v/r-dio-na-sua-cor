import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CreditCard,
  Headphones,
  LockKeyhole,
  Radio,
  ShieldCheck,
} from "lucide-react";

const PAYMENT_URL = "https://pay.lowify.com.br/checkout?product_id=Yv30kP";

export const Route = createFileRoute("/renovar")({
  component: RenewPage,
});

function RenewPage() {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#071438] px-4 py-6 text-white sm:px-6 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-48 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#ffd400]/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(59,130,246,0.12),transparent_32%),radial-gradient(circle_at_85%_80%,rgba(244,114,182,0.09),transparent_28%),radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.07),transparent_42%)]" />
      </div>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link to="/" className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd400]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-[#ffd400]">
            <Radio className="h-5 w-5" />
          </span>
          <span className="text-sm font-extrabold tracking-wide sm:text-base">Rádio Assembleia de Deus</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white sm:px-4 sm:text-sm">
          <ArrowLeft className="h-4 w-4" />
          Voltar ao site
        </Link>
      </header>

      <section className="mx-auto my-auto grid w-full max-w-6xl items-center gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-16">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd400]/20 bg-[#ffd400]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#ffe66d]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffd400] shadow-[0_0_12px_rgba(253,224,71,0.9)]" />
            Renovação do site
          </div>
          <h1 className="mt-6 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Continue conectado.
            <span className="mt-2 block bg-gradient-to-r from-[#ffe66d] via-[#ffd400] to-amber-500 bg-clip-text text-transparent">
              Renove seu site.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
            Faça a renovação de forma simples e continue mantendo o site da rádio disponível para seus ouvintes.
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                <Check className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">Pagamento online</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">Conclua a renovação pela página de pagamento.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-200">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-white">Sua rádio continua</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">Mantenha seu espaço online para a audiência.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.07] p-2 shadow-[0_30px_100px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <div className="rounded-[1.55rem] border border-white/[0.07] bg-[#0d1b3b]/95 p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd400]/10 text-[#ffe66d]">
                  <CreditCard className="h-6 w-6" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[11px] font-bold text-emerald-200">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Checkout online
                </span>
              </div>

              <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-[#ffe66d]">Próximo passo</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white">Renove agora</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Você será direcionado para finalizar o pagamento na plataforma Lowify.
              </p>

              <a
                href={PAYMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-7 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#ffd400] to-[#f59e0b] px-5 py-4 text-base font-extrabold text-[#172033] shadow-lg shadow-[#ffd400]/15 transition duration-200 hover:-translate-y-0.5 hover:from-[#ffe66d] hover:to-amber-300 hover:shadow-[#ffd400]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe66d] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1b3b] active:translate-y-0"
              >
                <CreditCard className="h-5 w-5" />
                Renovar agora
                <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>

              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <p className="text-xs leading-5 text-slate-400">
                  Após concluir o pagamento, aguarde a confirmação e a atualização do status do seu site.
                </p>
              </div>

              <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Você será levado ao ambiente de pagamento
              </div>
            </div>
          </div>
          <p className="mt-5 text-center text-xs leading-5 text-slate-500">
            Precisa de ajuda? Entre em contato com a equipe responsável pela rádio.
          </p>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500 sm:flex-row">
        <span>Rádio Assembleia de Deus · Tucumã</span>
        <Link to="/admin" className="inline-flex items-center gap-2 font-semibold text-slate-400 transition hover:text-[#ffe66d]">
          <CheckCircle2 className="h-4 w-4" />
          Acesso administrativo
        </Link>
      </footer>
    </main>
  );
}
