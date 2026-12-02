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

const PAYMENT_URL = "https://pay.lowify.com.br/checkout?product_id=zih6X6";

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
            <div className="relative overflow-hidden rounded-[1.55rem] border border-white/[0.09] bg-gradient-to-b from-[#13264b] to-[#0b1834] p-6 sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#ffd400]/10 blur-3xl" />
              <div aria-hidden="true" className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#ffd400]/80 to-transparent" />

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ffd400]/20 bg-[#ffd400]/10 text-[#ffd400] shadow-lg shadow-[#ffd400]/5">
                  <CreditCard className="h-7 w-7" />
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200 sm:text-[11px]">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Pagamento seguro
                </span>
              </div>

              <div className="relative mt-8">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#ffd400]">Próximo passo · 01</p>
                <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Renove agora</h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-slate-300">
                  Seu site da rádio merece continuar no ar. Finalize a renovação em poucos passos pela plataforma de pagamento Lowify.
                </p>
              </div>

              <a
                href={PAYMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative mt-8 flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#ffd400] via-[#ffe66d] to-[#f59e0b] px-5 py-4 text-base font-black text-[#071438] shadow-[0_12px_35px_rgba(255,212,0,0.18)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(255,212,0,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe66d] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1b3b] active:translate-y-0"
              >
                <CreditCard className="h-5 w-5" />
                <span>Renovar agora</span>
                <ArrowUpRight className="h-5 w-5 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </a>

              <div className="relative mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">E depois do pagamento?</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      Aguarde a confirmação. Assim que o pagamento for identificado, o status do seu site será atualizado.
                    </p>
                  </div>
                </div>
              </div>

              <div className="relative mt-5 flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
                <LockKeyhole className="h-3.5 w-3.5 text-emerald-300" />
                Você continuará em um ambiente externo e protegido de pagamento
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
