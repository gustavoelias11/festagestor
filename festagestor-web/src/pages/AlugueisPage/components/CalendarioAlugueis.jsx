import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Navigation,
  Package,
  Plus,
  Wrench,
} from "lucide-react";
import { itemService } from "../../../services/itemService";
import {
  formatarHora,
  formatarMoeda,
  formatarTipoItem,
} from "../../../utils/formatters";
import {
  formatarStatusAluguel,
  gerarGradeCalendarioMensal,
  gerarUrlGoogleMaps,
  mapearOcupacaoItensNoPeriodo,
  obterEstiloBadgeStatusAluguel,
  paraChaveDataLocal,
  STATUS_ALUGUEL,
} from "../../../utils/aluguelUtils";

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function obterCorPontoStatus(status) {
  switch (status) {
    case STATUS_ALUGUEL.PENDENTE:
      return "bg-warning";
    case STATUS_ALUGUEL.CONFIRMADO:
      return "bg-confirmed";
    case STATUS_ALUGUEL.MONTADO:
      return "bg-primary";
    case STATUS_ALUGUEL.FINALIZADO:
      return "bg-success";
    case STATUS_ALUGUEL.CANCELADO:
      return "bg-danger";
    default:
      return "bg-muted-foreground";
  }
}

function obterEstiloPilulaCalendario(status) {
  switch (status) {
    case STATUS_ALUGUEL.PENDENTE:
      return "bg-warning/15 text-warning border-warning/30";
    case STATUS_ALUGUEL.CONFIRMADO:
      return "bg-confirmed/15 text-confirmed border-confirmed/30";
    case STATUS_ALUGUEL.MONTADO:
      return "bg-primary/15 text-primary border-primary/30";
    case STATUS_ALUGUEL.FINALIZADO:
      return "bg-success/15 text-success border-success/30";
    case STATUS_ALUGUEL.CANCELADO:
      return "bg-danger/10 text-danger border-danger/20 line-through opacity-70";
    default:
      return "bg-surface-muted text-foreground border-border";
  }
}

function formatarDataExtenso(chaveData) {
  if (!chaveData) return "";
  const [ano, mes, dia] = chaveData.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(ano, mes - 1, dia));
}

export function CalendarioAlugueis({ alugueisFiltrados = [], todosAlugueis = [] }) {
  const navigate = useNavigate();

  const hoje = useMemo(() => new Date(), []);
  const [mesVisivel, setMesVisivel] = useState(() => ({
    ano: hoje.getFullYear(),
    mes: hoje.getMonth(),
  }));
  const [diaSelecionado, setDiaSelecionado] = useState(() =>
    paraChaveDataLocal(new Date()),
  );

  const [catalogoItens, setCatalogoItens] = useState([]);
  const [carregandoCatalogo, setCarregandoCatalogo] = useState(true);
  const [abaPainelDia, setAbaPainelDia] = useState("eventos");

  useEffect(() => {
    let ativo = true;
    itemService
      .listar()
      .then((lista) => {
        if (ativo) setCatalogoItens(lista);
      })
      .catch((err) => console.error("Erro ao carregar itens no calendário:", err))
      .finally(() => {
        if (ativo) setCarregandoCatalogo(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const celulasMes = useMemo(
    () =>
      gerarGradeCalendarioMensal(
        mesVisivel.ano,
        mesVisivel.mes,
        alugueisFiltrados,
      ),
    [mesVisivel.ano, mesVisivel.mes, alugueisFiltrados],
  );

  const celulaSelecionada = useMemo(
    () => celulasMes.find((c) => c.chaveData === diaSelecionado) ?? null,
    [celulasMes, diaSelecionado],
  );

  // Calcula disponibilidade real do estoque na data selecionada (00:00 até 23:59) usando todos os aluguéis ativos
  const disponibilidadeDia = useMemo(() => {
    if (!diaSelecionado || catalogoItens.length === 0) {
      return { livres: [], ocupadosOuManutencao: [] };
    }

    const mapaOcupacao = mapearOcupacaoItensNoPeriodo(
      catalogoItens,
      todosAlugueis,
      `${diaSelecionado}T00:00:00`,
      `${diaSelecionado}T23:59:59`,
    );

    const livres = [];
    const ocupadosOuManutencao = [];

    for (const item of catalogoItens) {
      if (item.status === "MANUTENCAO") {
        ocupadosOuManutencao.push({ item, motivo: "Em manutenção" });
        continue;
      }
      const ocupacao = mapaOcupacao.get(item.id);
      if (ocupacao?.esgotadoCerto) {
        ocupadosOuManutencao.push({ item, motivo: "Reservado na data" });
      } else {
        livres.push({
          item,
          observacao: ocupacao
            ? `${ocupacao.reservados}/${ocupacao.totalUnidades} reservada(s)`
            : null,
        });
      }
    }

    return { livres, ocupadosOuManutencao };
  }, [diaSelecionado, catalogoItens, todosAlugueis]);

  const tituloMes = useMemo(() => {
    const data = new Date(mesVisivel.ano, mesVisivel.mes, 1);
    return new Intl.DateTimeFormat("pt-BR", {
      month: "long",
      year: "numeric",
    }).format(data);
  }, [mesVisivel]);

  const navegarMes = (delta) => {
    setMesVisivel((atual) => {
      const novaData = new Date(atual.ano, atual.mes + delta, 1);
      return { ano: novaData.getFullYear(), mes: novaData.getMonth() };
    });
  };

  const irParaHoje = () => {
    const agora = new Date();
    setMesVisivel({ ano: agora.getFullYear(), mes: agora.getMonth() });
    setDiaSelecionado(paraChaveDataLocal(agora));
  };

  const eventosDiaSelecionado = celulaSelecionada?.eventos ?? [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
      {/* Grade Mensal do Calendário */}
      <section className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden">
        {/* Barra do Mês */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 border-b border-border/60">
          <h2 className="text-lg font-bold text-foreground capitalize">
            {tituloMes}
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={irParaHoje}
              className="h-8 rounded-md border border-input bg-background px-3 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              Hoje
            </button>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label="Mês anterior"
                onClick={() => navegarMes(-1)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Próximo mês"
                onClick={() => navegarMes(1)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Cabeçalho dos dias da semana */}
        <div className="grid grid-cols-7 border-b border-border/60 bg-surface-muted/50">
          {DIAS_SEMANA.map((dia) => (
            <div
              key={dia}
              className="py-2.5 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              {dia}
            </div>
          ))}
        </div>

        {/* Células dos dias */}
        <div className="grid grid-cols-7 divide-x divide-y divide-border/60">
          {celulasMes.map((celula) => {
            const selecionado = celula.chaveData === diaSelecionado;
            const visiveisDesktop = celula.eventos.slice(0, 2);
            const restantes = Math.max(
              0,
              celula.eventos.length - visiveisDesktop.length,
            );

            return (
              <button
                key={celula.chaveData}
                type="button"
                onClick={() => setDiaSelecionado(celula.chaveData)}
                className={`min-h-20 sm:min-h-28 p-1.5 sm:p-2 text-left flex flex-col transition-colors cursor-pointer focus:outline-none ${
                  selecionado
                    ? "bg-primary/5 ring-2 ring-inset ring-primary"
                    : celula.ehMesAtual
                      ? "bg-surface hover:bg-surface-muted/50"
                      : "bg-surface-muted/30 text-muted-foreground hover:bg-surface-muted/60"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      celula.ehHoje
                        ? "bg-primary text-primary-foreground"
                        : celula.ehMesAtual
                          ? "text-foreground"
                          : "text-muted-foreground/70"
                    }`}
                  >
                    {celula.numeroDia}
                  </span>

                  {celula.eventos.length > 0 && (
                    <span className="sm:hidden text-[10px] font-bold text-primary">
                      {celula.eventos.length}
                    </span>
                  )}
                </div>

                {/* Indicadores compactos em pontos no Mobile */}
                {celula.eventos.length > 0 && (
                  <div className="flex sm:hidden flex-wrap gap-1 mt-auto pb-0.5">
                    {celula.eventos.slice(0, 4).map(({ aluguel }) => (
                      <span
                        key={aluguel.id}
                        className={`h-2 w-2 rounded-full ${obterCorPontoStatus(
                          aluguel.status,
                        )}`}
                      />
                    ))}
                  </div>
                )}

                {/* Pílulas com nome do cliente no Desktop/Tablet */}
                <div className="hidden sm:flex flex-col gap-1 w-full overflow-hidden">
                  {visiveisDesktop.map(({ aluguel, etapaNoDia }) => (
                    <div
                      key={`${celula.chaveData}-${aluguel.id}`}
                      className={`truncate rounded border px-1.5 py-0.5 text-[11px] font-semibold ${obterEstiloPilulaCalendario(
                        aluguel.status,
                      )}`}
                      title={`${aluguel.nomeCliente} (${formatarStatusAluguel(aluguel.status)})`}
                    >
                      {etapaNoDia === "retirada" ? "↩ " : ""}
                      {aluguel.nomeCliente}
                    </div>
                  ))}
                  {restantes > 0 && (
                    <span className="text-[11px] font-semibold text-muted-foreground pl-1">
                      +{restantes} {restantes === 1 ? "evento" : "eventos"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Painel Lateral do Dia Selecionado (Eventos + Disponibilidade + Novo Aluguel na data) */}
      <aside className="rounded-xl border border-border bg-surface p-5 shadow-sm space-y-4 xl:sticky xl:top-8">
        <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Agenda do Dia
            </span>
            <h3 className="text-base font-bold text-foreground capitalize mt-0.5">
              {formatarDataExtenso(diaSelecionado)}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/alugueis/novo?data=${diaSelecionado}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Agendar dia
          </button>
        </div>

        {/* Sub-abas do painel do dia: Eventos vs. Itens Livres */}
        <div className="grid grid-cols-2 rounded-lg bg-surface-muted p-1 gap-1">
          <button
            type="button"
            onClick={() => setAbaPainelDia("eventos")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              abaPainelDia === "eventos"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Eventos ({eventosDiaSelecionado.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaPainelDia("disponibilidade")}
            className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              abaPainelDia === "disponibilidade"
                ? "bg-surface text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Itens Livres ({disponibilidadeDia.livres.length})
          </button>
        </div>

        {abaPainelDia === "eventos" ? (
          eventosDiaSelecionado.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background/60 py-10 px-4 text-center">
              <CalendarDays className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm font-semibold text-foreground">
                Dia livre de eventos
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Nenhum contrato ativo nesta data. Clique em &ldquo;Agendar dia&rdquo; para criar um aluguel já nesta data.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {eventosDiaSelecionado.map(({ aluguel, etapaNoDia }) => {
                const urlMaps = gerarUrlGoogleMaps(aluguel.endereco);
                const rotuloEtapa =
                  etapaNoDia === "bate_volta"
                    ? "Entrega e Retirada hoje"
                    : etapaNoDia === "entrega"
                      ? "Entrega hoje"
                      : etapaNoDia === "retirada"
                        ? "Retirada hoje"
                        : "Evento em andamento";

                return (
                  <div
                    key={aluguel.id}
                    className="rounded-xl border border-border bg-background/50 p-3.5 space-y-2.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-foreground truncate">
                          {aluguel.nomeCliente}
                        </p>
                        <p className="text-xs text-primary font-semibold flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {rotuloEtapa} • {formatarHora(aluguel.dataEntrega)} às{" "}
                          {formatarHora(aluguel.dataRetirada)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${obterEstiloBadgeStatusAluguel(
                          aluguel.status,
                        )}`}
                      >
                        {formatarStatusAluguel(aluguel.status)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(aluguel.itens ?? []).map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1 rounded bg-surface border border-border px-2 py-0.5 text-[11px] font-medium text-foreground"
                        >
                          <Package className="w-3 h-3 text-primary" />
                          {item.nomeItem} ({item.quantidade}x)
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/60">
                      <span className="text-sm font-bold text-primary">
                        {formatarMoeda(aluguel.valorTotal ?? 0)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {urlMaps && (
                          <a
                            href={urlMaps}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Abrir rota no Google Maps"
                            className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                          >
                            <Navigation className="w-3 h-3" />
                            Maps
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/alugueis/${aluguel.id}`)}
                          className="inline-flex items-center gap-1 rounded-md border border-input bg-surface px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
                        >
                          <FileText className="w-3 h-3 text-muted-foreground" />
                          Abrir
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : carregandoCatalogo ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Verificando estoque disponível...
          </div>
        ) : (
          <div className="space-y-4 max-h-[480px] overflow-y-auto pr-1">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-success flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Disponíveis nesta data ({disponibilidadeDia.livres.length})
              </p>
              {disponibilidadeDia.livres.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nenhum item disponível para esta data.
                </p>
              ) : (
                <ul className="divide-y divide-border/50 rounded-lg border border-border overflow-hidden">
                  {disponibilidadeDia.livres.map(({ item, observacao }) => (
                    <li
                      key={item.id}
                      className="px-3 py-2 bg-surface flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {item.nome}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Cód: {item.id} • {formatarTipoItem(item.tipo)}
                          {observacao ? ` • ${observacao}` : ""}
                        </p>
                      </div>
                      <span className="font-bold text-primary shrink-0">
                        {formatarMoeda(item.precoAluguel)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {disponibilidadeDia.ocupadosOuManutencao.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-2">
                  <Wrench className="w-3.5 h-3.5 text-danger" />
                  Indisponíveis ({disponibilidadeDia.ocupadosOuManutencao.length})
                </p>
                <ul className="divide-y divide-border/50 rounded-lg border border-border/70 bg-surface-muted/40 overflow-hidden">
                  {disponibilidadeDia.ocupadosOuManutencao.map(
                    ({ item, motivo }) => (
                      <li
                        key={item.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs opacity-75"
                      >
                        <span className="font-medium text-foreground truncate">
                          {item.nome} (Cód: {item.id})
                        </span>
                        <span className="text-[11px] font-semibold text-danger shrink-0">
                          {motivo}
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
