import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Headphones,
  Home,
  LockKeyhole,
  Radio,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

export const Route = createFileRoute("/renovacao-confirmada")({
  component: RenewalConfirmedPage,
});

function RenewalConfirmedPage() {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#071438] px-4 py-6 text-white sm:px-6 sm:py-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="absolute -bottom-48 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#ffd400]/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(16,185,129,0.10),transparent_35%),radial-gradient(circle_at_85%_80%,rgba(59,130,246,0.12),transparent_32%)]" />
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

      <section className="mx-auto my-auto w-full max-w-3xl py-12 sm:py-16">
        <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] shadow-[0_30px_100px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          <div className="relative overflow-hidden px-6 pb-8 pt-9 text-center sm:px-12 sm:pb-10 sm:pt-12">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald-400/15 blur-3xl" />
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] border border-emerald-300/25 bg-emerald-300/10 text-emerald-300 shadow-[0_0_50px_rgba(16,185,129,0.12)] sm:h-24 sm:w-24">
              <CheckCircle2 className="h-11 w-11 sm:h-14 sm:w-14" strokeWidth={1.8} />
            </div>
            <div className="relative mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Retorno do pagamento recebido
            </div>
            <h1 className="relative mt-5 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              Obrigado por renovar!
              <span className="mt-2 block bg-gradient-to-r from-[#ffe66d] via-[#ffd400] to-amber-500 bg-clip-text text-transparent">
                Sua rádio é importante.
              </span>
            </h1>
            <p className="relative mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Estamos felizes em continuar fazendo parte da sua caminhada. Confira abaixo o que acontece após concluir o pagamento.
            </p>
          </div>

          <div className="border-t border-white/[0.08] bg-[#0b1a3a]/70 px-6 py-7 sm:px-12 sm:py-9">
            <div className="flex items-start gap-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4 sm:p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-300/10 text-[#ffd966]">
                <Clock3 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">Aguardando confirmação</h2>
                <p className="mt-1.5 text-xs leading-6 text-slate-300 sm:text-sm">
                  O retorno para esta página não confirma, sozinho, a aprovação do pagamento. Assim que a plataforma confirmar a transação, a renovação poderá ser identificada e o acesso atualizado.
                </p>
              </div>
            </div>

            <div className="mt-8">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#ffd400]">Próximos passos</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
                    <Check className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">1. Aguarde a aprovação</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">A confirmação depende do processamento da plataforma de pagamento.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-400/10 text-blue-200">
                    <Radio className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">2. Acompanhe seu site</p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">Após a confirmação, confira se o acesso e os serviços estão ativos.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <Link to="/" className="group inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffd400] to-amber-400 px-5 py-3.5 text-sm font-black text-[#071438] shadow-[0_10px_30px_rgba(255,212,0,0.14)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_35px_rgba(255,212,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe66d]">
                <Home className="h-5 w-5" />
                Ir para a rádio
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-bold text-white transition hover:border-emerald-300/40 hover:bg-emerald-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
                <Headphones className="h-5 w-5 text-emerald-300" />
                Preciso de ajuda
              </a>
            </div>

            <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center text-[11px] leading-5 text-slate-500 sm:flex-row">
              <LockKeyhole className="h-3.5 w-3.5 text-emerald-300" />
              <span>Seus dados de pagamento são tratados pela plataforma de pagamento.</span>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center text-xs text-slate-500 sm:flex-row">
          <Smartphone className="h-4 w-4 text-[#ffd400]" />
          <span>Você pode continuar ouvindo a programação pelo celular ou computador.</span>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500 sm:flex-row">
        <span>Rádio Assembleia de Deus · Tucumã</span>
        <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" /> Atendimento e suporte</span>
      </footer>
    </main>
  );
}
