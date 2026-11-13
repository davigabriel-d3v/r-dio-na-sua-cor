import { createFileRoute } from "@tanstack/react-router";

const ATALHO_URL = "https://yearling-scarlet-kwvfemiq.edgeone.dev/";

export const Route = createFileRoute("/atalho")({
  head: () => ({
    meta: [
      { title: "Atalho" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AtalhoPage,
});

function AtalhoPage() {
  return (
    <main className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-black">
      <iframe
        src={ATALHO_URL}
        title="Conteúdo da página de atalho"
        className="h-full w-full border-0"
        allow="fullscreen; autoplay; clipboard-read; clipboard-write"
        referrerPolicy="no-referrer"
      />
    </main>
  );
}
