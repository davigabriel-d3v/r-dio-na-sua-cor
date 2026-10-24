import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock3, Headphones, Home, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/renovacao-confirmada")({
  component: RenewalConfirmedPage,
});

function RenewalConfirmedPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-blue-950 px-4 py-12 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-yellow-400/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl" />
      <section className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.06] p-7 shadow-2xl backdrop-blur sm:p-10">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-400/15 text-yellow-300">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-yellow-300">Rádio Assembleia de Deus</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Pagamento enviado!</h1>
        <p className="mt-4 leading-7 text-slate-300">
          Obrigado por renovar. Se você concluiu o pagamento, a confirmação pode levar alguns instantes. O acesso será liberado assim que o pagamento for confirmado e o status do site for atualizado.
        </p>
        <div className="mt-7 flex items-start gap-3 rounded-xl border border-yellow-300/20 bg-yellow-300/10 p-4 text-sm text-slate-200">
          <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-yellow-300" />
          <p>Esta página, por si só, não confirma que o pagamento foi aprovado. Se o acesso não for liberado após a confirmação, entre em contato com a equipe da rádio.</p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3.5 font-bold text-blue-950 transition hover:bg-yellow-300">
            <Home className="h-5 w-5" /> Ir para a rádio
          </Link>
          <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3.5 font-bold text-white transition hover:bg-white/10">
            <Headphones className="h-5 w-5" /> Falar com a equipe
          </a>
        </div>
        <Link to="/admin" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-yellow-300 hover:text-white">
          <ShieldCheck className="h-4 w-4" /> Acesso administrativo
        </Link>
      </section>
    </main>
  );
}
