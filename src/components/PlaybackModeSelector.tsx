import { Music2, Radio, Youtube, CheckCircle2, Play, Pause } from "lucide-react";

export type RadioPlaybackSource = "uploaded" | "youtube";

type PlaybackModeSelectorProps = {
  customMode: boolean;
  playbackSource: RadioPlaybackSource;
  activePlaybackSource: RadioPlaybackSource;
  selectedTrackTitle: string | null;
  loading: boolean;
  onSelectSource: (source: RadioPlaybackSource) => void;
  onToggleMode: () => void;
};

export default function PlaybackModeSelector({
  customMode,
  playbackSource,
  activePlaybackSource,
  selectedTrackTitle,
  loading,
  onSelectSource,
  onToggleMode,
}: PlaybackModeSelectorProps) {
  const isSameSourceActive = customMode && playbackSource === activePlaybackSource;
  const activeLabel = customMode
    ? activePlaybackSource === "youtube" ? "YouTube" : "Biblioteca"
    : "Transmissão ao vivo";

  return (
    <section aria-labelledby="radio-playback-source-title" className="mt-5 space-y-4 rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Controle de áudio</p>
          <h3 id="radio-playback-source-title" className="mt-1 text-lg font-extrabold">Escolha o que vai tocar</h3>
          <p className="mt-1 text-sm text-muted-foreground">Selecione uma fonte, depois ative. A seleção sozinha não interrompe o áudio atual.</p>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-extrabold ${customMode ? "bg-emerald-100 text-emerald-800" : "bg-muted text-muted-foreground"}`}>
          <span className={`h-2 w-2 rounded-full ${customMode ? "bg-emerald-600" : "bg-muted-foreground"}`} />
          Tocando: {activeLabel}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          aria-pressed={playbackSource === "uploaded"}
          onClick={() => onSelectSource("uploaded")}
          className={`rounded-xl border-2 p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${playbackSource === "uploaded" ? "border-primary bg-primary/10 shadow-sm" : "border-border bg-card hover:border-primary/50"}`}
        >
          <span className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Music2 className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">Biblioteca de áudios</span>
              <span className="mt-1 block text-sm text-muted-foreground">Arquivos MP3 e outros áudios enviados</span>
            </span>
            {playbackSource === "uploaded" && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}
          </span>
          <span className="mt-3 block text-xs font-bold text-muted-foreground">{playbackSource === "uploaded" ? "FONTE SELECIONADA" : "SELECIONAR FONTE"}</span>
        </button>

        <button
          type="button"
          aria-pressed={playbackSource === "youtube"}
          onClick={() => onSelectSource("youtube")}
          className={`rounded-xl border-2 p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${playbackSource === "youtube" ? "border-primary bg-primary/10 shadow-sm" : "border-border bg-card hover:border-primary/50"}`}
        >
          <span className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-600"><Youtube className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">Música do YouTube</span>
              <span className="mt-1 block text-sm text-muted-foreground">Reprodução pelo player oficial incorporado</span>
            </span>
            {playbackSource === "youtube" && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />}
          </span>
          <span className="mt-3 block text-xs font-bold text-muted-foreground">{playbackSource === "youtube" ? "FONTE SELECIONADA" : "SELECIONAR FONTE"}</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
            {customMode ? <Pause className="h-5 w-5" /> : <Radio className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold">{customMode ? selectedTrackTitle || (activePlaybackSource === "youtube" ? "Música do YouTube" : "Música personalizada") : "Transmissão ao vivo"}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{customMode ? "A fonte personalizada está ativada para os ouvintes." : "A programação ao vivo está selecionada."}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onToggleMode}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 font-extrabold transition disabled:cursor-not-allowed disabled:opacity-60 ${isSameSourceActive ? "border bg-card text-foreground hover:bg-muted" : "bg-primary text-primary-foreground hover:opacity-90"}`}
        >
          {isSameSourceActive ? <><Pause className="h-4 w-4" /> Desativar e voltar ao vivo</> : <><Play className="h-4 w-4" /> Ativar fonte selecionada</>}
        </button>
      </div>
    </section>
  );
}
