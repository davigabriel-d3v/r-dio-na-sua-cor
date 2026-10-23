import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Gem, MessageCircle, Radio, Sparkles, Star } from "lucide-react";

export const Route = createFileRoute("/patrocinar")({
  head: () => ({ meta: [
    { title: "Planos de Patrocínio | Rádio Assembleia de Deus Tucumã" },
    { name: "description", content: "Conheça os planos de patrocínio da Rádio Assembleia de Deus Tucumã." },
  ] }),
  component: SponsorshipPage,
});

const plans = [
  { name: "Bronze", price: "R$ 50,00", tone: "border-amber-700/30 from-amber-50 to-white", iconTone: "bg-amber-100 text-amber-800", icon: Star, benefits: ["Nome da empresa divulgado na rádio.", "1 chamada de agradecimento por hora.", "Presença na área de patrocinadores do aplicativo."] },
  { name: "Prata", price: "R$ 100,00", tone: "border-slate-300 from-slate-100 to-white", iconTone: "bg-slate-200 text-slate-700", icon: Sparkles, benefits: ["2 chamadas comerciais por hora.", "Banner da empresa no aplicativo.", "Links para WhatsApp, Instagram ou site.", "Divulgação da marca na rádio."] },
  { name: "Ouro", price: "R$ 200,00", tone: "border-amber-400 from-amber-50 to-white", iconTone: "bg-amber-100 text-amber-700", icon: Gem, popular: true, benefits: ["4 chamadas comerciais por hora.", "Spot publicitário de até 30 segundos.", "Banner em destaque no aplicativo.", "Divulgação de promoções e novidades.", "Link direto para contato da empresa."] },
  { name: "Diamante", price: "R$ 350,00", tone: "border-sky-300 from-sky-50 to-white", iconTone: "bg-sky-100 text-sky-700", icon: Gem, benefits: ["6 chamadas comerciais por hora.", "Spot publicitário de até 30 segundos.", "Banner premium com prioridade de exibição.", "Divulgação de campanhas, eventos e ofertas.", "Menções especiais em programas selecionados."] },
];

function SponsorshipPage() {
  const whatsapp = (plan: string, price: string) => {
    const message = `Olá! Tenho interesse no Plano ${plan} da Rádio Assembleia de Deus Tucumã, no valor de ${price}/mês. Gostaria de saber como posso me tornar patrocinador.`;
    return `https://wa.me/559491045646?text=${encodeURIComponent(message)}`;
  };
  return <main className="min-h-screen bg-background text-foreground">
    <section className="border-b border-primary/10 bg-gradient-to-b from-primary/10 via-background to-background">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm font-bold text-primary hover:bg-primary/5"><ArrowLeft className="h-4 w-4" /> Voltar para a rádio</Link>
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-primary"><Radio className="h-4 w-4" /> Apoie nossa rádio</span>
          <h1 className="mt-5 font-display text-3xl font-black text-primary sm:text-4xl md:text-5xl">Planos de Patrocínio</h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">Sua marca em sintonia com nossos ouvintes</p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Escolha o plano ideal para divulgar sua empresa, seus serviços e suas promoções na Rádio Assembleia de Deus Tucumã.</p>
        </div>
      </div>
    </section>
    <section aria-label="Planos disponíveis" className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-2 xl:grid-cols-4">
      {plans.map((plan) => { const Icon = plan.icon; return <article key={plan.name} className={`relative flex h-full flex-col rounded-3xl border bg-gradient-to-b p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-6 ${plan.tone} ${plan.popular ? "ring-2 ring-amber-400/70 shadow-lg" : ""}`}>
        {plan.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-1.5 text-xs font-black text-slate-950 shadow">Mais popular</span>}
        <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${plan.iconTone}`}><Icon className="h-6 w-6" aria-hidden="true" /></div>
        <h2 className="text-2xl font-black text-primary">Plano {plan.name}</h2>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-3xl font-black tracking-tight text-foreground">{plan.price}</span><span className="text-sm font-semibold text-muted-foreground">/mês</span></p>
        <div className="my-5 h-px bg-border" />
        <ul className="flex-1 space-y-3">{plan.benefits.map((benefit) => <li key={benefit} className="flex items-start gap-2.5 text-sm leading-5 text-foreground/80"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Check className="h-3.5 w-3.5" aria-hidden="true" /></span><span>{benefit}</span></li>)}</ul>
        <a href={whatsapp(plan.name, plan.price)} target="_blank" rel="noopener noreferrer" aria-label={`Quero ser patrocinador — Plano ${plan.name}, ${plan.price} por mês`} className={`mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-center text-sm font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${plan.popular ? "bg-[#25D366] text-white hover:bg-[#1fb95a]" : "bg-primary text-primary-foreground hover:opacity-90"}`}><MessageCircle className="h-4 w-4" aria-hidden="true" /> Quero ser patrocinador</a>
      </article>; })}
    </section>
    <section className="mx-4 mb-12 rounded-3xl bg-[#071f78] px-5 py-10 text-center text-white sm:mx-6 sm:px-8 sm:py-12 lg:mx-auto lg:max-w-6xl">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-200">Anuncie com a gente</p>
      <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-black sm:text-3xl">Sua empresa merece ser ouvida!</h2>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base">Apoie a Rádio Assembleia de Deus Tucumã e fortaleça a divulgação do seu negócio. Entre em contato para escolher seu plano e colocar sua marca em sintonia com nossos ouvintes.</p>
      <a href={whatsapp("Patrocínio", "a combinar")} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#1fb95a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#071f78]"><MessageCircle className="h-5 w-5" aria-hidden="true" /> Falar com a equipe pelo WhatsApp</a>
    </section>
  </main>;
}
