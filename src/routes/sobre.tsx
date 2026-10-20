import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Heart, Info, Radio, MessageCircle, Code2, Home, ListMusic, Headphones } from "lucide-react";
// Usa o arquivo público compartilhado com a página inicial para manter a logo consistente.
const RADIO_LOGO = "/logo-512.png";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre o aplicativo — Rádio Assembleia de Deus Tucumã" },
      { name: "description", content: "Conheça a Rádio Assembleia de Deus Tucumã, seus termos de uso, política de privacidade e canais oficiais." },
    ],
  }),
  component: SobrePage,
});

function SobrePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <img src={RADIO_LOGO} alt="Logo da Rádio Assembleia de Deus Tucumã" className="h-11 w-11 object-contain" />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold uppercase tracking-wide text-primary sm:text-base">Assembleia de Deus Tucumã</p>
              <p className="text-xs text-muted-foreground">Sobre o aplicativo</p>
            </div>
          </div>
          <Link to="/" className="inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold text-primary transition hover:bg-muted">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Voltar ao início</span><span className="sm:hidden">Início</span>
          </Link>
        </div>
      </header>

      <section className="bg-blue-gradient text-primary-foreground">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Heart className="mx-auto h-10 w-10 text-flame-yellow" />
            <p className="mt-4 text-sm font-extrabold uppercase tracking-[0.2em] text-flame-yellow">Conheça a plataforma</p>
            <h1 className="mt-2 font-display text-4xl md:text-5xl">Sobre o aplicativo</h1>
            <p className="mt-5 text-base leading-7 opacity-90 md:text-lg">
              A Rádio Assembleia de Deus Tucumã é uma plataforma criada para aproximar a igreja e os ouvintes,
              compartilhando louvores, mensagens bíblicas e programação cristã. Nosso objetivo é levar a Palavra
              de Deus a mais lares, facilitar o acesso à transmissão e permitir que os ouvintes participem enviando
              pedidos de músicas.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Info className="h-5 w-5 text-flame-yellow" /><h2 className="text-lg font-bold">Versão</h2></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Versão 1.0.0 — edição inicial da plataforma de rádio online.</p>
            </article>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Code2 className="h-5 w-5 text-flame-yellow" /><h2 className="text-lg font-bold">Desenvolvimento</h2></div>
              <div className="mt-3 text-sm leading-6 opacity-90"><p>Desenvolvido e mantido pela equipe responsável pela Rádio Assembleia de Deus Tucumã.</p><p className="mt-3 text-center font-bold text-flame-yellow">by _davhz.xn</p></div>
            </article>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3"><Radio className="h-5 w-5 text-flame-yellow" /><h2 className="text-lg font-bold">Atualizações recentes</h2></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Navegação adaptada a celulares, formulário para pedidos de músicas, reprodução de vinhetas e contato rápido pelo WhatsApp.</p>
            </article>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <details className="group rounded-2xl border border-white/15 bg-white/10 p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold"><span>Termos de uso</span><span className="text-flame-yellow transition group-open:rotate-45">＋</span></summary>
              <div className="mt-4 space-y-3 text-sm leading-6 opacity-90">
                <p>Ao utilizar esta plataforma, você concorda em usá-la de forma respeitosa e conforme a legislação aplicável.</p>
                <p>Não envie conteúdo ilegal, ofensivo, abusivo ou que viole os direitos de terceiros por meio dos pedidos de música. O envio de um pedido não garante que a música será reproduzida; a seleção depende da programação e da equipe da rádio.</p>
                <p>A transmissão, a programação e as funcionalidades podem ser alteradas, interrompidas ou atualizadas para manutenção e melhorias.</p>
              </div>
            </details>
            <details className="group rounded-2xl border border-white/15 bg-white/10 p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold"><span>Política de privacidade</span><span className="text-flame-yellow transition group-open:rotate-45">＋</span></summary>
              <div className="mt-4 space-y-3 text-sm leading-6 opacity-90">
                <p>O formulário de pedidos solicita seu nome, o nome da música e, opcionalmente, uma mensagem. Essas informações são usadas para receber, organizar e avaliar os pedidos enviados à rádio.</p>
                <p>Evite incluir dados pessoais sensíveis ou informações de terceiros na mensagem. O acesso e o tratamento dos pedidos devem ficar restritos às pessoas responsáveis pela operação da rádio e ocorrer conforme a legislação de proteção de dados aplicável.</p>
                <p>A plataforma utiliza serviços técnicos para disponibilizar o site e a transmissão. Para solicitar informações sobre os dados enviados, entre em contato com a equipe responsável pelo canal oficial abaixo.</p>
              </div>
            </details>
            <details className="group rounded-2xl border border-white/15 bg-white/10 p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-lg font-bold"><span>Direitos autorais</span><span className="text-flame-yellow transition group-open:rotate-45">＋</span></summary>
              <div className="mt-4 space-y-3 text-sm leading-6 opacity-90">
                <p>© {new Date().getFullYear()} Rádio Assembleia de Deus Tucumã. Todos os direitos reservados.</p>
                <p>A marca e os elementos visuais da rádio pertencem aos seus respectivos titulares. Músicas e demais conteúdos permanecem sob os direitos de seus autores e titulares.</p>
              </div>
            </details>
            <article className="rounded-2xl border border-white/15 bg-white/10 p-5">
              <div className="flex items-center gap-3"><MessageCircle className="h-5 w-5 text-flame-yellow" /><h2 className="text-lg font-bold">Contato oficial</h2></div>
              <p className="mt-3 text-sm leading-6 opacity-90">Para dúvidas, suporte, privacidade ou informações sobre a programação, fale diretamente com a equipe da rádio pelo WhatsApp.</p>
              <a href="https://wa.me/559491045646" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1fb95a]"><MessageCircle className="h-4 w-4" /> Chamar no WhatsApp</a>
            </article>
          </div>
        </div>
      </section>

      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#071438]/95 text-slate-300 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md">
        <div className="mx-auto grid max-w-4xl grid-cols-4">
          <Link to="/" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Home className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">INÍCIO</span>
          </Link>
          <Link to="/" search={{ pedido: "1" } as any} className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <ListMusic className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">PEDIR MÚSICA</span>
          </Link>
          <Link to="/" hash="programacao" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-center transition hover:bg-white/10 hover:text-[#ffd400]">
            <Headphones className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">PROGRAMAÇÃO</span>
          </Link>
          <Link to="/sobre" aria-current="page" className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 bg-[#ffd400]/15 px-2 py-3 text-center text-[#ffd400] transition">
            <Info className="h-7 w-7" strokeWidth={2.3} />
            <span className="text-xs font-extrabold sm:text-sm">SOBRE</span>
          </Link>
        </div>
      </nav>

      <footer className="bg-[#071438] px-5 py-8 pb-28 text-center text-sm text-white/70 md:pb-8">
        <p>© {new Date().getFullYear()} Rádio Assembleia de Deus Tucumã</p>
        <Link to="/" className="mt-2 inline-block font-semibold transition hover:text-[#ffd400]">Voltar para a rádio</Link>
      </footer>
    </main>
  );
}
