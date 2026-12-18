import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Minus,
  Package,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import { ComboboxSelect } from "../../../components/ui/ComboboxSelect";
import {
  formatarMoeda,
  formatarTipoItem,
} from "../../../utils/formatters";

const FILTROS_TIPO = [
  { id: "todos", label: "Todos" },
  { id: "brinquedo", label: "Brinquedos" },
  { id: "decoracao", label: "Decorações" },
];

export function CestaItensAluguel({
  catalogoItens,
  carregandoItens,
  onCarregarItens,
  itensCesta,
  onAdicionarItem,
  onAlterarQuantidade,
  onRemoverItem,
  mapaOcupacao,
}) {
  const [filtroTipo, setFiltroTipo] = useState("todos");

  const idsNaCesta = useMemo(
    () => new Set(itensCesta.map((i) => i.idItem)),
    [itensCesta],
  );

  const opcoesFiltradasPorTipo = useMemo(() => {
    if (filtroTipo === "todos") return catalogoItens;
    return catalogoItens.filter(
      (item) => (item.tipo ?? "").toLowerCase() === filtroTipo,
    );
  }, [catalogoItens, filtroTipo]);

  const verificarItemDesabilitado = (item) => {
    if (idsNaCesta.has(item.id)) return true;
    if (item.status === "MANUTENCAO") return true;
    const ocupacao = mapaOcupacao.get(item.id);
    if (ocupacao?.esgotadoCerto && ocupacao.totalUnidades <= 1) return true;
    return false;
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">
            3. Cesta de Itens (Brinquedos e Decorações)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pesquise e adicione múltiplos itens ao contrato de aluguel
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-surface-muted p-1 gap-1">
          {FILTROS_TIPO.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroTipo(f.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                filtroTipo === f.id
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Combobox de adição de itens */}
      <ComboboxSelect
        options={opcoesFiltradasPorTipo}
        value={null}
        onOpen={onCarregarItens}
        isLoading={carregandoItens}
        keepOpenOnSelect={true}
        clearable={false}
        placeholder="+ Pesquisar e adicionar item à cesta..."
        searchPlaceholder="Buscar item por nome, tema, dimensão ou código..."
        emptyMessage="Nenhum item encontrado no catálogo."
        getOptionKey={(item) => item.id}
        getOptionLabel={(item) => `${item.nome} (Cód: ${item.id})`}
        getOptionSearchText={(item) =>
          [
            item.nome,
            item.id,
            item.tipo,
            item.tema,
            item.dimensao,
          ]
            .filter(Boolean)
            .join(" ")
        }
        isOptionDisabled={verificarItemDesabilitado}
        onChange={(itemEscolhido) => {
          if (itemEscolhido) onAdicionarItem(itemEscolhido);
        }}
        renderOption={(item) => {
          const jaAdicionado = idsNaCesta.has(item.id);
          const emManutencao = item.status === "MANUTENCAO";
          const ocupacao = mapaOcupacao.get(item.id);

          return (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-foreground truncate">
                    {item.nome}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Cód: {item.id} • {formatarTipoItem(item.tipo)}
                  </span>
                </div>

                {emManutencao && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-danger">
                    <Wrench className="w-3 h-3" />
                    Indisponível (Em manutenção)
                  </span>
                )}

                {!emManutencao && jaAdicionado && (
                  <span className="mt-0.5 inline-block text-xs font-semibold text-primary">
                    Já adicionado na cesta
                  </span>
                )}

                {!emManutencao && !jaAdicionado && ocupacao && (
                  <span
                    className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                      ocupacao.totalUnidades <= 1 ? "text-danger" : "text-warning"
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    {ocupacao.totalUnidades <= 1
                      ? "Ocupado no período selecionado"
                      : `${ocupacao.reservados} de ${ocupacao.totalUnidades} un. com mesmo nome reservada(s) na data`}
                  </span>
                )}
              </div>

              <span className="font-bold text-primary shrink-0">
                {formatarMoeda(item.precoAluguel)}
              </span>
            </div>
          );
        }}
      />

      {/* Itens adicionados à cesta */}
      {itensCesta.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background py-10 px-4 text-center">
          <div className="bg-primary/10 text-primary p-2.5 rounded-full mb-2">
            <Package className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Sua cesta de aluguel está vazia
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Clique no campo acima para buscar e incluir brinquedos ou decorações.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/60 rounded-xl border border-border overflow-hidden">
          {itensCesta.map((item) => {
            const ocupacao = mapaOcupacao.get(item.idItem);
            const conflitoData = ocupacao && ocupacao.totalUnidades <= 1;

            return (
              <div
                key={item.idItem}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-4 hover:bg-surface-muted/30 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="bg-primary/10 text-primary p-2 rounded-lg shrink-0 mt-0.5">
                    <Package className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate">
                      {item.nome}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {formatarTipoItem(item.tipo)} • Cód: {item.idItem} •{" "}
                      {formatarMoeda(item.precoUnitario)} / un.
                    </p>
                    {conflitoData && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-danger">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Este item possui conflito de data com outro aluguel ativo!
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  {/* Controle de quantidade */}
                  <div className="inline-flex items-center rounded-lg border border-input bg-background">
                    <button
                      type="button"
                      aria-label={`Diminuir quantidade de ${item.nome}`}
                      onClick={() =>
                        onAlterarQuantidade(item.idItem, item.quantidade - 1)
                      }
                      disabled={item.quantidade <= 1}
                      className="h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-foreground">
                      {item.quantidade}
                    </span>
                    <button
                      type="button"
                      aria-label={`Aumentar quantidade de ${item.nome}`}
                      onClick={() =>
                        onAlterarQuantidade(item.idItem, item.quantidade + 1)
                      }
                      className="h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Subtotal da linha */}
                  <div className="text-right min-w-24">
                    <span className="block text-sm font-bold text-primary">
                      {formatarMoeda(item.precoUnitario * item.quantidade)}
                    </span>
                  </div>

                  <button
                    type="button"
                    title="Remover da cesta"
                    aria-label={`Remover ${item.nome} da cesta`}
                    onClick={() => onRemoverItem(item.idItem)}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
