import { createFileRoute } from "@tanstack/react-router";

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
    <main className="flex min-h-screen w-full items-center justify-center overflow-hidden bg-black">
      <img
        src="https://yearling-scarlet-kwvfemiq.edgeone.dev/"
        alt="Imagem da página de atalho"
        className="block h-screen w-full object-contain"
        draggable={false}
      />
    </main>
  );
}
