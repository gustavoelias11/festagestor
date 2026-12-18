import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  List,
  Plus,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { Sidebar } from "../../components/layout/Sidebar";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { aluguelService } from "../../services/aluguelService";
import { formatarMoeda } from "../../utils/formatters";
import {
  LABELS_STATUS_ALUGUEL,
  STATUS_ALUGUEL,
} from "../../utils/aluguelUtils";
import { AluguelCard } from "./components/AluguelCard";
import { CalendarioAlugueis } from "./components/CalendarioAlugueis";

function AluguelCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-sm animate-pulse space-y-4">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-surface-muted" />
          <div>
            <div className="h-4 w-36 rounded bg-surface-muted mb-2" />
            <div className="h-3 w-24 rounded bg-surface-muted" />
          </div>
        </div>
        <div className="h-5 w-20 rounded-full bg-surface-muted" />
      </div>
      <div className="h-16 w-full rounded-lg bg-surface-muted" />
      <div className="flex gap-2">
        <div className="h-6 w-28 rounded bg-surface-muted" />
        <div className="h-6 w-24 rounded bg-surface-muted" />
      </div>
      <div className="flex justify-between items-center pt-3 border-t border-border/60">
        <div className="h-6 w-24 rounded bg-surface-muted" />
        <div className="h-8 w-28 rounded-md bg-surface-muted" />
      </div>
    </div>
  );
}

const ABAS_PERIODO = [
  { id: "todos", label: "Todos" },
  { id: "proximos", label: "Próximos e Ativos" },
  { id: "historico", label: "Histórico" },
];

export default function AlugueisPage() {
  const navigate = useNavigate();

  const [alugueis, setAlugueis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [erroAcao, setErroAcao] = useState("");

  // Modo de visualização: "lista" ou "calendario"
  const [modoVisualizacao, setModoVisualizacao] = useState("lista");

  // Filtros
  const [abaAtiva, setAbaAtiva] = useState("todos");
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [dataInicioFiltro, setDataInicioFiltro] = useState("");
  const [dataFimFiltro, setDataFimFiltro] = useState("");

  // Confirmação de mudança rápida de status
  const [transicaoPendente, setTransicaoPendente] = useState(null);
  const [atualizandoStatus, setAtualizandoStatus] = useState(false);

  const tratarErroApi = useCallback(
    (error) => {
      console.error("Erro ao carregar aluguéis:", error);
      if (
        error.response &&
        (error.response.status === 401 || error.response.status === 403)
      ) {
        navigate("/");
        return;
      }
      setErroCarregamento(
        error.response?.data?.mensagem ||
          "Não foi possível carregar os contratos de aluguel. Tente novamente.",
      );
    },
    [navigate],
  );

  useEffect(() => {
    let isMounted = true;

    aluguelService
      .listarTodos()
      .then((lista) => {
        if (isMounted) setAlugueis(lista);
      })
      .catch((error) => {
        if (isMounted) tratarErroApi(error);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tratarErroApi]);

  const handleRecarregar = async () => {
    setLoading(true);
    setErroCarregamento("");
    try {
      const lista = await aluguelService.listarTodos();
      setAlugueis(lista);
    } catch (error) {
      tratarErroApi(error);
    } finally {
      setLoading(false);
    }
  };

  // Resumo rápido (KPIs) calculado com useMemo, filtrando faturamento pelo mês atual (dia 1 a 30/31) ou período escolhido
  const estatisticas = useMemo(() => {
    let ativosOuFuturos = 0;
    let pendentes = 0;
    let finalizados = 0;
    let faturamentoPeriodo = 0;

    const agora = new Date();
    const temFiltroDataCustomizado = Boolean(dataInicioFiltro || dataFimFiltro);

    const inicioJanela = dataInicioFiltro
      ? new Date(`${dataInicioFiltro}T00:00:00`)
      : new Date(agora.getFullYear(), agora.getMonth(), 1, 0, 0, 0, 0);

    const fimJanela = dataFimFiltro
      ? new Date(`${dataFimFiltro}T23:59:59.999`)
      : new Date(agora.getFullYear(), agora.getMonth() + 1, 0, 23, 59, 59, 999);

    const nomeMesAtual = new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: "numeric",
    })
      .format(agora)
      .replace(".", "");

    const rotuloFaturamento = temFiltroDataCustomizado
      ? "Faturamento no Período"
      : `Faturamento (${nomeMesAtual})`;

    for (const aluguel of alugueis) {
      if (aluguel.status === STATUS_ALUGUEL.PENDENTE) pendentes += 1;
      if (aluguel.status === STATUS_ALUGUEL.FINALIZADO) finalizados += 1;
      if (
        aluguel.status !== STATUS_ALUGUEL.FINALIZADO &&
        aluguel.status !== STATUS_ALUGUEL.CANCELADO
      ) {
        ativosOuFuturos += 1;
      }

      if (
        aluguel.status !== STATUS_ALUGUEL.CANCELADO &&
        aluguel.status !== STATUS_ALUGUEL.PENDENTE
      ) {
        const dataRef = new Date(aluguel.dataEntrega);
        const dentroDoInicio =
          !inicioJanela ||
          (!Number.isNaN(dataRef.getTime()) && dataRef >= inicioJanela);
        const dentroDoFim =
          !fimJanela ||
          (!Number.isNaN(dataRef.getTime()) && dataRef <= fimJanela);

        if (dentroDoInicio && dentroDoFim) {
          faturamentoPeriodo += Number(aluguel.valorTotal ?? 0);
        }
      }
    }

    return {
      ativosOuFuturos,
      pendentes,
      finalizados,
      faturamentoPeriodo,
      rotuloFaturamento,
      historicoTotal: alugueis.length - ativosOuFuturos,
    };
  }, [alugueis, dataInicioFiltro, dataFimFiltro]);

  // Filtro e ordenação com useMemo
  const alugueisFiltrados = useMemo(() => {
    const termo = termoBusca.trim().toLowerCase();

    const filtrados = alugueis.filter((aluguel) => {
      const isEncerrado =
        aluguel.status === STATUS_ALUGUEL.FINALIZADO ||
        aluguel.status === STATUS_ALUGUEL.CANCELADO;

      if (abaAtiva === "proximos" && isEncerrado) return false;
      if (abaAtiva === "historico" && !isEncerrado) return false;

      if (filtroStatus !== "TODOS" && aluguel.status !== filtroStatus) {
        return false;
      }

      if (dataInicioFiltro) {
        const inicio = new Date(`${dataInicioFiltro}T00:00:00`);
        const entrega = new Date(aluguel.dataEntrega);
        if (!Number.isNaN(entrega.getTime()) && entrega < inicio) return false;
      }

      if (dataFimFiltro) {
        const fim = new Date(`${dataFimFiltro}T23:59:59`);
        const entrega = new Date(aluguel.dataEntrega);
        if (!Number.isNaN(entrega.getTime()) && entrega > fim) return false;
      }

      if (!termo) return true;

      const matchId = `#${aluguel.id}`.includes(termo) || String(aluguel.id) === termo;
      const matchCliente = (aluguel.nomeCliente ?? "").toLowerCase().includes(termo);
      const matchItens = (aluguel.itens ?? []).some((i) =>
        (i.nomeItem ?? "").toLowerCase().includes(termo),
      );
      const end = aluguel.endereco ?? {};
      const matchEndereco = [end.logradouro, end.bairro, end.cidade, end.uf]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(termo);

      return matchId || matchCliente || matchItens || matchEndereco;
    });

    return [...filtrados].sort((a, b) => {
      const dataA = new Date(a.dataEntrega).getTime() || 0;
      const dataB = new Date(b.dataEntrega).getTime() || 0;
      // Na aba de próximos, mostra a entrega mais próxima primeiro; nas demais, mais recentes primeiro
      return abaAtiva === "proximos" ? dataA - dataB : dataB - dataA;
    });
  }, [
    alugueis,
    abaAtiva,
    filtroStatus,
    dataInicioFiltro,
    dataFimFiltro,
    termoBusca,
  ]);

  const possuiFiltroAtivo =
    termoBusca.trim() !== "" ||
    filtroStatus !== "TODOS" ||
    dataInicioFiltro !== "" ||
    dataFimFiltro !== "" ||
    abaAtiva !== "todos";

  const limparFiltros = () => {
    setAbaAtiva("todos");
    setTermoBusca("");
    setFiltroStatus("TODOS");
    setDataInicioFiltro("");
    setDataFimFiltro("");
  };

  const handleConfirmarTransicao = async () => {
    if (!transicaoPendente) return;
    const { aluguel, transicao } = transicaoPendente;

    setAtualizandoStatus(true);
    setErroAcao("");
    try {
      const atualizado = await aluguelService.atualizarStatus(
        aluguel.id,
        transicao.novoStatus,
      );
      setAlugueis((listaAtual) =>
        listaAtual.map((item) => (item.id === atualizado.id ? atualizado : item)),
      );
      setTransicaoPendente(null);
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
      setTransicaoPendente(null);
      setErroAcao(
        error.response?.data?.mensagem ||
          "Não foi possível atualizar o status do aluguel.",
      );
    } finally {
      setAtualizandoStatus(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-7xl mx-auto w-full">
          {/* Cabeçalho */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Aluguéis
              </h1>
              <p className="text-muted-foreground mt-1">
                Acompanhe os próximos eventos, gerencie status e consulte o histórico completo
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              {/* Alternador Lista vs. Calendário */}
              <div className="inline-flex rounded-lg border border-border bg-surface p-1 gap-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setModoVisualizacao("lista")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    modoVisualizacao === "lista"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Lista
                </button>
                <button
                  type="button"
                  onClick={() => setModoVisualizacao("calendario")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    modoVisualizacao === "calendario"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Calendário
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate("/alugueis/novo")}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 shrink-0 gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Aluguel
              </button>
            </div>
          </div>

          {/* Resumo Rápido */}
          {!loading && !erroCarregamento && alugueis.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Próximos / Ativos
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {estatisticas.ativosOuFuturos}
                  </p>
                </div>
                <div className="bg-primary/10 text-primary p-2.5 rounded-lg">
                  <CalendarClock className="w-5 h-5" />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Aguardando Confirmação
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {estatisticas.pendentes}
                  </p>
                </div>
                <div className="bg-warning/10 text-warning p-2.5 rounded-lg">
                  <Clock className="w-5 h-5" />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Finalizados
                  </p>
                  <p className="text-2xl font-bold text-foreground mt-1">
                    {estatisticas.finalizados}
                  </p>
                </div>
                <div className="bg-success/10 text-success p-2.5 rounded-lg">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {estatisticas.rotuloFaturamento}
                  </p>
                  <p className="text-xl font-bold text-success mt-1">
                    {formatarMoeda(estatisticas.faturamentoPeriodo)}
                  </p>
                </div>
                <div className="bg-success/10 text-success p-2.5 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </div>
          )}

          {/* Alertas de erro */}
          {(erroCarregamento || erroAcao) && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="font-medium">{erroCarregamento || erroAcao}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {erroCarregamento && (
                  <button
                    type="button"
                    onClick={handleRecarregar}
                    className="rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-white hover:bg-danger/90 transition-colors cursor-pointer"
                  >
                    Tentar novamente
                  </button>
                )}
                {erroAcao && (
                  <button
                    type="button"
                    aria-label="Fechar alerta"
                    onClick={() => setErroAcao("")}
                    className="rounded-full p-1 hover:bg-danger/10 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Abas de período + Barra de Filtros */}
          <div className="rounded-xl border border-border bg-surface p-4 shadow-sm mb-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div className="inline-flex rounded-lg bg-surface-muted p-1 gap-1">
                {ABAS_PERIODO.map((aba) => {
                  const ativo = abaAtiva === aba.id;
                  const contador =
                    aba.id === "todos"
                      ? alugueis.length
                      : aba.id === "proximos"
                        ? estatisticas.ativosOuFuturos
                        : estatisticas.historicoTotal;

                  return (
                    <button
                      key={aba.id}
                      type="button"
                      onClick={() => setAbaAtiva(aba.id)}
                      className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        ativo
                          ? "bg-surface text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>{aba.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                          ativo
                            ? "bg-primary/10 text-primary"
                            : "bg-background text-muted-foreground"
                        }`}
                      >
                        {contador}
                      </span>
                    </button>
                  );
                })}
              </div>

              {possuiFiltroAtivo && (
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Limpar filtros
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="relative md:col-span-5">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  aria-label="Buscar aluguéis"
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  placeholder="Buscar por cliente, item, endereço, cidade ou #código..."
                  className="flex h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filtrar por status"
                  value={filtroStatus}
                  onChange={(e) => setFiltroStatus(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option value="TODOS">Todos os status</option>
                  {Object.entries(LABELS_STATUS_ALUGUEL).map(([valor, label]) => (
                    <option key={valor} value={valor}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <input
                  type="date"
                  aria-label="Data inicial da entrega"
                  title="Entregas a partir desta data"
                  value={dataInicioFiltro}
                  onChange={(e) => setDataInicioFiltro(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="md:col-span-2">
                <input
                  type="date"
                  aria-label="Data final da entrega"
                  title="Entregas até esta data"
                  value={dataFimFiltro}
                  onChange={(e) => setDataFimFiltro(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Listagem ou Calendário */}
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <AluguelCardSkeleton key={index} />
              ))}
            </div>
          ) : modoVisualizacao === "calendario" ? (
            <CalendarioAlugueis
              alugueisFiltrados={alugueisFiltrados}
              todosAlugueis={alugueis}
            />
          ) : !erroCarregamento && alugueis.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface py-16 px-4 text-center">
              <div className="bg-primary/10 p-3 rounded-full text-primary mb-3">
                <CalendarDays className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Nenhum contrato de aluguel registrado
              </h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-md">
                Registre seu primeiro contrato selecionando um cliente, os brinquedos ou decorações e as datas do evento.
              </p>
              <button
                type="button"
                onClick={() => navigate("/alugueis/novo")}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Criar primeiro aluguel
              </button>
            </div>
          ) : !erroCarregamento && alugueisFiltrados.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface py-14 px-4 text-center">
              <div className="bg-surface-muted p-3 rounded-full text-muted-foreground mb-3">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                Nenhum aluguel encontrado com os filtros atuais
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Altere os filtros de período, status ou termo pesquisado para visualizar outros contratos.
              </p>
              <button
                type="button"
                onClick={limparFiltros}
                className="mt-4 rounded-md border border-input bg-surface px-4 py-1.5 text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {alugueisFiltrados.map((aluguel) => (
                <AluguelCard
                  key={aluguel.id}
                  aluguel={aluguel}
                  onAbrirDetalhes={(id) => navigate(`/alugueis/${id}`)}
                  onSolicitarTransicao={(alvo, transicao) =>
                    setTransicaoPendente({ aluguel: alvo, transicao })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <ConfirmModal
        isOpen={!!transicaoPendente}
        onClose={() => {
          if (atualizandoStatus) return;
          setTransicaoPendente(null);
        }}
        onConfirm={handleConfirmarTransicao}
        title={transicaoPendente?.transicao.label ?? "Confirmar alteração"}
        message={
          transicaoPendente
            ? `Contrato #${transicaoPendente.aluguel.id} (${transicaoPendente.aluguel.nomeCliente}): ${transicaoPendente.transicao.descricao}`
            : ""
        }
        confirmText={transicaoPendente?.transicao.label ?? "Confirmar"}
        cancelText="Voltar"
        isDestructive={!!transicaoPendente?.transicao.destrutiva}
        isLoading={atualizandoStatus}
      />
    </div>
  );
}
