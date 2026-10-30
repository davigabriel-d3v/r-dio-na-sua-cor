import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Heart, QrCode, ShieldCheck, Sparkles } from "lucide-react";

export const Route = createFileRoute("/doacoes")({
  head: () => ({ meta: [
    { title: "Faça uma Doação | Rádio Assembleia de Deus Tucumã" },
    { name: "description", content: "Apoie a Rádio Assembleia de Deus Tucumã com uma contribuição via Pix." },
  ] }),
  component: DonationsPage,
});

const PIX_KEY = "radio.assdedeustuc@hotmail.com";
const MERCHANT_NAME = "DARLAN PEREIRA BRITO GOMES";
const CITY = "TUCUMA";

function tlv(id: string, value: string) {
  return id + String(value.length).padStart(2, "0") + value;
}

function crc16(payload: string) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function createPixPayload() {
  const merchantAccount = tlv("00", "br.gov.bcb.pix") + tlv("01", PIX_KEY);
  const additionalData = tlv("05", "***");
  const payload = "000201" + "010212" + tlv("26", merchantAccount) + "52040000" + "5303986" + "5802BR" + tlv("59", MERCHANT_NAME) + tlv("60", CITY) + tlv("62", additionalData) + "6304";
  return payload + crc16(payload);
}

function DonationsPage() {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const pixPayload = useMemo(() => createPixPayload(), []);
  const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=" + encodeURIComponent(pixPayload);

  const copy = async (value: string, type: "key" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      if (type === "key") { setCopiedKey(true); window.setTimeout(() => setCopiedKey(false), 2500); }
      else { setCopiedCode(true); window.setTimeout(() => setCopiedCode(false), 2500); }
    } catch {
      window.prompt("Copie o conteúdo abaixo:", value);
    }
  };

  return <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
    <div className="mx-auto max-w-5xl">
      <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold text-primary transition hover:bg-primary/5"><ArrowLeft className="h-4 w-4" /> Voltar para a rádio</Link>
      <header className="mx-auto mt-8 max-w-3xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500"><Heart className="h-8 w-8" fill="currentColor" /></div>
        <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.22em] text-primary">Apoie nosso trabalho</p>
        <h1 className="mt-2 text-3xl font-black text-primary sm:text-5xl">Faça sua doação</h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">Sua contribuição ajuda a manter a Rádio Assembleia de Deus Tucumã no ar, levando louvores, mensagens e a Palavra de Deus a mais pessoas.</p>
      </header>

      <section className="mx-auto mt-8 grid max-w-4xl items-center gap-6 rounded-3xl border border-primary/15 bg-card p-5 shadow-xl sm:mt-10 sm:grid-cols-[1fr_320px] sm:gap-8 sm:p-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-extrabold text-emerald-600"><ShieldCheck className="h-4 w-4" /> Doação via Pix</div>
          <h2 className="mt-4 text-2xl font-black sm:text-3xl">Doe pelo QR Code ou pela chave Pix</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Abra o aplicativo do seu banco, escolha Pix e escaneie o QR Code. Você também pode copiar a chave e colar no aplicativo do banco.</p>
          <div className="mt-6 rounded-2xl border border-border bg-background p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Chave Pix (e-mail)</p>
            <p className="mt-2 break-all text-base font-extrabold text-primary sm:text-lg">{PIX_KEY}</p>
            <button type="button" onClick={() => void copy(PIX_KEY, "key")} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground transition hover:opacity-90 sm:w-auto">
              {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiedKey ? "Chave copiada!" : "Copiar chave Pix"}
            </button>
          </div>
          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Titular da chave</p>
            <p className="mt-1 font-bold">Darlan Pereira Brito Gomes</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {["R$ 10,00", "R$ 20,00", "R$ 50,00", "R$ 100,00"].map((amount) => <span key={amount} className="rounded-full border border-primary/20 bg-primary/5 px-3 py-2 text-sm font-extrabold text-primary">{amount}</span>)}
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Escolha o valor que desejar no aplicativo do seu banco. Os valores acima são apenas sugestões; qualquer contribuição é bem-vinda.</p>
        </div>
        <div className="mx-auto w-full max-w-[320px] rounded-3xl border border-border bg-white p-4 text-center shadow-md">
          <div className="flex items-center justify-center gap-2 text-sm font-extrabold text-slate-900"><QrCode className="h-5 w-5" /> QR Code Pix</div>
          <img src={qrUrl} alt="QR Code Pix para doar à Rádio Assembleia de Deus Tucumã" width="320" height="320" className="mx-auto mt-3 aspect-square w-full max-w-[280px] object-contain" />
          <p className="mt-2 text-xs font-semibold text-slate-600">Aponte a câmera do aplicativo do seu banco</p>
          <button type="button" onClick={() => void copy(pixPayload, "code")} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-slate-700">
            {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiedCode ? "Código Pix copiado!" : "Copiar código Pix"}
          </button>
        </div>
      </section>

      <section className="mx-auto mt-7 max-w-4xl rounded-3xl bg-[#071f78] px-5 py-8 text-center text-white sm:px-8">
        <Sparkles className="mx-auto h-7 w-7 text-amber-300" />
        <h2 className="mt-3 text-xl font-black sm:text-2xl">Deus abençoe sua vida!</h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-blue-100">Muito obrigado por apoiar a Rádio Assembleia de Deus Tucumã. Cada contribuição faz diferença para continuarmos levando essa mensagem mais longe.</p>
      </section>
      <footer className="mt-8 pb-24 text-center text-xs text-muted-foreground">Rádio Assembleia de Deus Tucumã · Gratidão por sua contribuição.</footer>
    </div>
  </main>;
}
