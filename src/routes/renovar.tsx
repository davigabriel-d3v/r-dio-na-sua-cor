import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";

const PAYMENT_URL = "https://pay.lowify.com.br/checkout?product_id=LSrFni";

export const Route = createFileRoute("/renovar")({
  component: RenewPage,
});

function RenewPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
      <section className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.06] p-7 shadow-2xl sm:p-10">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
          <CreditCard className="h-7 w-7" />
        </div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-300">Renovação do site</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Mantenha seu site ativo</h1>
        <p className="mt-4 leading-7 text-slate-300">
          Para renovar o acesso e manter seu site funcionando normalmente, continue pelo link seguro de pagamento abaixo.
        </p>
        <a href={PAYMENT_URL} target="_blank" rel="noopener noreferrer"
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-4 font-bold text-white transition hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
          <CreditCard className="h-5 w-5" /> Renovar agora
        </a>
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <p>Após realizar o pagamento, aguarde a confirmação e a atualização do status do site pelo administrador.</p>
        </div>
        <Link to="/admin" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-300 hover:text-white">
          <CheckCircle2 className="h-4 w-4" /> Acesso administrativo
        </Link>
      </section>
    </main>
  );
}
