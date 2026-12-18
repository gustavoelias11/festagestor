import { CalendarClock, Clock, FileText, MapPin, Package } from "lucide-react";
import {
  formatarDataHora,
  formatarMoeda,
  obterIniciais,
} from "../../../utils/formatters";
import {
  formatarStatusAluguel,
  obterEstiloBadgeStatusAluguel,
  obterSituacaoTemporalAluguel,
  obterTransicoesPermitidasAluguel,
} from "../../../utils/aluguelUtils";

export function AluguelCard({ aluguel, onAbrirDetalhes, onSolicitarTransicao }) {
  const situacao = obterSituacaoTemporalAluguel(aluguel);
  const transicoes = obterTransicoesPermitidasAluguel(aluguel.status);
  const acaoPrincipal = transicoes.find((t) => !t.destrutiva) ?? null;

  const endereco = aluguel.endereco ?? {};
  const enderecoResumo = [
    [endereco.logradouro, endereco.numero].filter(Boolean).join(", "),
    [endereco.cidade, endereco.uf].filter(Boolean).join("/"),
  ]
    .filter(Boolean)
    .join(" — ");

  const itens = aluguel.itens ?? [];
  const itensVisiveis = itens.slice(0, 3);
  const itensRestantes = Math.max(0, itens.length - itensVisiveis.length);

  const obterClasseBotaoAcao = (variante) => {
    switch (variante) {
      case "confirmed":
        return "bg-confirmed/10 text-confirmed hover:bg-confirmed hover:text-white border-confirmed/30";
      case "primary":
        return "bg-primary/10 text-primary hover:bg-primary hover:text-white border-primary/30";
      case "success":
        return "bg-success/10 text-success hover:bg-success hover:text-white border-success/30";
      default:
        return "bg-accent text-foreground hover:bg-surface-muted border-border";
    }
  };

  return (
    <div
      onClick={() => onAbrirDetalhes(aluguel.id)}
      className="rounded-xl border border-border bg-surface text-foreground shadow-sm hover:shadow-md transition-all cursor-pointer p-5 flex flex-col gap-4"
    >
      {/* Topo: Cliente + Status */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 shrink-0 rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground flex items-center justify-center font-bold text-sm shadow-sm">
            {obterIniciais(aluguel.nomeCliente)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-base leading-tight text-foreground truncate">
                {aluguel.nomeCliente}
              </h3>
              <span className="text-xs font-medium text-muted-foreground bg-surface-muted px-2 py-0.5 rounded-md">
                #{aluguel.id}
              </span>
            </div>
            {situacao.rotulo && (
              <span
                className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                  situacao.chave === "em_andamento"
                    ? "text-primary"
                    : situacao.chave === "pendente_retorno"
                      ? "text-warning"
                      : "text-muted-foreground"
                }`}
              >
                <Clock className="w-3 h-3" />
                {situacao.rotulo}
              </span>
            )}
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold shrink-0 ${obterEstiloBadgeStatusAluguel(
            aluguel.status,
          )}`}
        >
          {formatarStatusAluguel(aluguel.status)}
        </span>
      </div>

      {/* Meio: Datas e Endereço */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-lg bg-surface-muted/50 border border-border/60 p-3 text-sm">
        <div className="flex items-start gap-2.5">
          <CalendarClock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <div className="space-y-0.5 text-xs">
            <p className="text-foreground">
              <span className="font-semibold text-muted-foreground">Entrega: </span>
              <span className="font-medium">{formatarDataHora(aluguel.dataEntrega)}</span>
            </p>
            <p className="text-foreground">
              <span className="font-semibold text-muted-foreground">Retirada: </span>
              <span className="font-medium">{formatarDataHora(aluguel.dataRetirada)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 min-w-0">
          <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {enderecoResumo || "Endereço não informado"}
          </p>
        </div>
      </div>

      {/* Lista de itens em chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {itensVisiveis.length === 0 ? (
          <span className="text-xs text-muted-foreground">Sem itens registrados</span>
        ) : (
          itensVisiveis.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
            >
              <Package className="w-3 h-3 text-primary shrink-0" />
              <span className="truncate max-w-44">{item.nomeItem}</span>
              <span className="text-muted-foreground">({item.quantidade}x)</span>
            </span>
          ))
        )}
        {itensRestantes > 0 && (
          <span className="inline-flex items-center rounded-md bg-surface-muted px-2 py-1 text-xs font-semibold text-muted-foreground">
            +{itensRestantes} {itensRestantes === 1 ? "item" : "itens"}
          </span>
        )}
      </div>

      {/* Rodapé: Valor Total e Ações */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-auto border-t border-border/60">
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Valor do contrato
          </span>
          <span className="text-lg font-bold text-primary">
            {formatarMoeda(aluguel.valorTotal ?? 0)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {acaoPrincipal && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSolicitarTransicao(aluguel, acaoPrincipal);
              }}
              className={`inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${obterClasseBotaoAcao(
                acaoPrincipal.variante,
              )}`}
            >
              {acaoPrincipal.label}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAbrirDetalhes(aluguel.id);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-input bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-muted-foreground" />
            Detalhes
          </button>
        </div>
      </div>
    </div>
  );
}
