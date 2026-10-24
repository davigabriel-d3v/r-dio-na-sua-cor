import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";

const PAYMENT_URL = "https://pay.lowify.com.br/checkout?product_id=VxjFnE";

export const Route = createFileRoute("/renovar")({
  component: RenewPage,
});

function RenewPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-blue-950 px-4 py-12 text-white">
      <section className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/[0.06] p-7 shadow-2xl sm:p-10">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-400/15 text-yellow-300">
          <CreditCard className="h-7 w-7" />
        </div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-yellow-300">Renovação de hospedagem e manutenção</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Renove a hospedagem e a manutenção da rádio</h1>
        <p className="mt-4 leading-7 text-slate-300">
          Este pagamento é referente à renovação mensal da hospedagem e dos serviços de manutenção do site da Rádio Assembleia de Deus Tucumã. Ele ajuda a manter o site disponível, funcionando e com suporte para correções e cuidados técnicos. Para renovar o próximo período, continue pelo link seguro de pagamento abaixo.
        </p>
        <a href={PAYMENT_URL} target="_blank" rel="noopener noreferrer"
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-4 font-bold text-blue-950 transition hover:bg-yellow-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300">
          <CreditCard className="h-5 w-5" /> Renovar agora
        </a>
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <p>Após realizar o pagamento, aguarde a confirmação da Lowify e a atualização automática da validade. A renovação é referente à hospedagem e manutenção do site.</p>
        </div>
        <Link to="/admin" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-yellow-300 hover:text-white">
          <CheckCircle2 className="h-4 w-4" /> Acesso administrativo
        </Link>
      </section>
    </main>
  );
}
