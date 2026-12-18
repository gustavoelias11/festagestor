import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  Navigation,
  Package,
  Plus,
  X,
  XCircle,
} from "lucide-react";
import { Sidebar } from "../../components/layout/Sidebar";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { aluguelService } from "../../services/aluguelService";
import {
  formatarDataHora,
  formatarMoeda,
  obterIniciais,
} from "../../utils/formatters";
import {
  calcularDuracaoEvento,
  formatarStatusAluguel,
  gerarUrlGoogleMaps,
  obterEstiloBadgeStatusAluguel,
  obterSituacaoTemporalAluguel,
  obterTransicoesPermitidasAluguel,
  STATUS_ALUGUEL,
} from "../../utils/aluguelUtils";

const ETAPAS_LINHA_DO_TEMPO = [
  { status: STATUS_ALUGUEL.PENDENTE, label: "Pendente", subtitulo: "Contrato registrado" },
  { status: STATUS_ALUGUEL.CONFIRMADO, label: "Confirmado", subtitulo: "Reserva garantida" },
  { status: STATUS_ALUGUEL.MONTADO, label: "Montado", subtitulo: "Itens no evento" },
  { status: STATUS_ALUGUEL.FINALIZADO, label: "Finalizado", subtitulo: "Itens devolvidos" },
];

export default function DetalheAluguelPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [aluguel, setAluguel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [erroAcao, setErroAcao] = useState("");
  const [mostrarSucessoCriacao, setMostrarSucessoCriacao] = useState(
    () => searchParams.get("criado") === "true",
  );

  const [transicaoSelecionada, setTransicaoSelecionada] = useState(null);
  const [atualizandoStatus, setAtualizandoStatus] = useState(false);

  const tratarErro = useCallback(
    (error) => {
      console.error("Erro ao buscar detalhes do aluguel:", error);
      if (
        error.response &&
        (error.response.status === 401 || error.response.status === 403)
      ) {
        navigate("/");
        return;
      }
      if (error.response?.status === 404) {
        setErroCarregamento("Contrato de aluguel não encontrado.");
        return;
      }
      setErroCarregamento(
        error.response?.data?.mensagem ||
          "Não foi possível carregar os detalhes deste aluguel.",
      );
    },
    [navigate],
  );

  useEffect(() => {
    let ativo = true;

    aluguelService
      .buscarPorId(id)
      .then((dados) => {
        if (ativo) setAluguel(dados);
      })
      .catch((error) => {
        if (ativo) tratarErro(error);
      })
      .finally(() => {
        if (ativo) setLoading(false);
      });

    return () => {
      ativo = false;
    };
  }, [id, tratarErro]);

  const dispensarBannerCriacao = () => {
    setMostrarSucessoCriacao(false);
    if (searchParams.has("criado")) {
      const novosParams = new URLSearchParams(searchParams);
      novosParams.delete("criado");
      setSearchParams(novosParams, { replace: true });
    }
  };

  const handleRecarregar = async () => {
    setLoading(true);
    setErroCarregamento("");
    try {
      const dados = await aluguelService.buscarPorId(id);
      setAluguel(dados);
    } catch (error) {
      tratarErro(error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarTransicao = async () => {
    if (!aluguel || !transicaoSelecionada) return;

    setAtualizandoStatus(true);
    setErroAcao("");
    try {
      const atualizado = await aluguelService.atualizarStatus(
        aluguel.id,
        transicaoSelecionada.novoStatus,
      );
      setAluguel(atualizado);
      setTransicaoSelecionada(null);
    } catch (error) {
      console.error("Erro ao alterar status:", error);
      setTransicaoSelecionada(null);
      setErroAcao(
        error.response?.data?.mensagem ||
          "Não foi possível alterar o status deste aluguel.",
      );
    } finally {
      setAtualizandoStatus(false);
    }
  };

  const resumoItens = useMemo(() => {
    if (!aluguel) {
      return { subtotalItens: 0, totalUnidades: 0, diferencaAjustes: 0 };
    }
    let subtotal = 0;
    let totalUnidades = 0;
    for (const item of aluguel.itens ?? []) {
      subtotal += Number(item.precoUnitario ?? 0) * Number(item.quantidade ?? 0);
      totalUnidades += Number(item.quantidade ?? 0);
    }
    const subtotalArredondado = Math.round((subtotal + Number.EPSILON) * 100) / 100;
    const diferencaAjustes =
      Math.round((Number(aluguel.valorTotal ?? 0) - subtotalArredondado + Number.EPSILON) * 100) /
      100;

    return {
      subtotalItens: subtotalArredondado,
      totalUnidades,
      diferencaAjustes,
    };
  }, [aluguel]);

  const transicoesPermitidas = aluguel
    ? obterTransicoesPermitidasAluguel(aluguel.status)
    : [];
  const situacaoTemporal = aluguel ? obterSituacaoTemporalAluguel(aluguel) : null;
  const duracaoEvento = aluguel
    ? calcularDuracaoEvento(aluguel.dataEntrega, aluguel.dataRetirada)
    : null;

  const indiceEtapaAtual = aluguel
    ? ETAPAS_LINHA_DO_TEMPO.findIndex((e) => e.status === aluguel.status)
    : -1;

  const obterEstiloBotaoTransicao = (variante) => {
    switch (variante) {
      case "confirmed":
        return "bg-confirmed text-white hover:bg-confirmed/90";
      case "primary":
        return "bg-primary text-white hover:bg-primary/90";
      case "success":
        return "bg-success text-white hover:bg-success/90";
      case "danger":
        return "border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-white";
      default:
        return "bg-primary text-white hover:bg-primary/90";
    }
  };

  const endereco = aluguel?.endereco ?? {};
  const urlMaps = gerarUrlGoogleMaps(endereco);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-6xl mx-auto w-full space-y-6">
          {/* Navegação superior */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate("/alugueis")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Aluguéis
            </button>

            <button
              type="button"
              onClick={() => navigate("/alugueis/novo")}
              className="inline-flex items-center gap-1.5 rounded-md border border-input bg-surface px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Aluguel
            </button>
          </div>

          {/* Banner de sucesso pós-cadastro */}
          {mostrarSucessoCriacao && aluguel && (
            <div
              role="status"
              className="flex items-center justify-between gap-4 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">
                    Contrato #{aluguel.id} registrado com sucesso!
                  </p>
                  <p className="text-xs text-foreground/80 mt-0.5">
                    O aluguel foi criado com status Pendente. Abaixo você pode acompanhar e avançar as etapas conforme o evento acontecer.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={dispensarBannerCriacao}
                className="rounded-full p-1 hover:bg-success/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Alertas de erro */}
          {(erroCarregamento || erroAcao) && (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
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

          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="rounded-xl border border-border bg-surface p-6 h-36" />
              <div className="rounded-xl border border-border bg-surface p-6 h-28" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-xl border border-border bg-surface p-6 h-48" />
                <div className="rounded-xl border border-border bg-surface p-6 h-48" />
              </div>
            </div>
          ) : (
            aluguel && (
              <>
                {/* Cabeçalho do Contrato + Ações Permitidas */}
                <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground font-bold text-lg flex items-center justify-center shrink-0 shadow-sm">
                        {obterIniciais(aluguel.nomeCliente)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h1 className="text-2xl font-bold text-foreground truncate">
                            Contrato #{aluguel.id}
                          </h1>
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${obterEstiloBadgeStatusAluguel(
                              aluguel.status,
                            )}`}
                          >
                            {formatarStatusAluguel(aluguel.status)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground">
                            {aluguel.nomeCliente}
                          </span>
                          {situacaoTemporal?.rotulo && (
                            <>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1 text-xs">
                                <Clock className="w-3.5 h-3.5 text-primary" />
                                {situacaoTemporal.rotulo}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Botão futuro de PDF + Ações de Status Permitidas */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled
                        title="A geração de PDF do contrato será integrada futuramente via backend Java"
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-muted px-3.5 py-2 text-xs font-semibold text-muted-foreground cursor-not-allowed"
                      >
                        <FileText className="w-4 h-4" />
                        Gerar Contrato PDF
                        <span className="rounded bg-background px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
                          Em breve
                        </span>
                      </button>

                      {transicoesPermitidas.map((transicao) => (
                        <button
                          key={transicao.novoStatus}
                          type="button"
                          onClick={() => setTransicaoSelecionada(transicao)}
                          className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition-colors cursor-pointer ${obterEstiloBotaoTransicao(
                            transicao.variante,
                          )}`}
                        >
                          {transicao.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Linha do tempo do ciclo de vida do aluguel */}
                  <div className="pt-5 border-t border-border/60">
                    {aluguel.status === STATUS_ALUGUEL.CANCELADO ? (
                      <div className="flex items-center gap-3 rounded-lg border border-danger/20 bg-danger/5 p-3.5 text-sm text-danger">
                        <XCircle className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-semibold">Contrato Cancelado</p>
                          <p className="text-xs text-muted-foreground">
                            Este aluguel foi cancelado e não permite novas alterações de status. Os itens vinculados estão liberados para outros contratos.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {ETAPAS_LINHA_DO_TEMPO.map((etapa, index) => {
                          const concluida = index < indiceEtapaAtual;
                          const atual = index === indiceEtapaAtual;

                          return (
                            <div
                              key={etapa.status}
                              className={`rounded-lg border p-3 flex items-center gap-3 transition-colors ${
                                atual
                                  ? "border-primary bg-primary/5"
                                  : concluida
                                    ? "border-success/30 bg-success/5"
                                    : "border-border bg-background/60 opacity-70"
                              }`}
                            >
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                  atual
                                    ? "bg-primary text-primary-foreground"
                                    : concluida
                                      ? "bg-success text-white"
                                      : "bg-surface-muted text-muted-foreground"
                                }`}
                              >
                                {concluida ? (
                                  <Check className="w-4 h-4" />
                                ) : (
                                  index + 1
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-foreground truncate">
                                  {etapa.label}
                                </p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {etapa.subtitulo}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                {/* Datas e Endereço */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-primary" />
                        Período do Evento
                      </h2>
                      {duracaoEvento && (
                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {duracaoEvento}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-lg bg-surface-muted/60 border border-border/60 p-3.5">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                          Entrega / Montagem
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          {formatarDataHora(aluguel.dataEntrega)}
                        </span>
                      </div>

                      <div className="rounded-lg bg-surface-muted/60 border border-border/60 p-3.5">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                          Retirada / Devolução
                        </span>
                        <span className="text-sm font-bold text-foreground">
                          {formatarDataHora(aluguel.dataRetirada)}
                        </span>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        Local de Entrega
                      </h2>
                      {urlMaps && (
                        <a
                          href={urlMaps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Abrir Rota
                          <ExternalLink className="w-3 h-3 opacity-75" />
                        </a>
                      )}
                    </div>

                    <div className="rounded-lg bg-surface-muted/60 border border-border/60 p-3.5 space-y-1 text-sm">
                      <p className="font-semibold text-foreground">
                        {[endereco.logradouro, endereco.numero]
                          .filter(Boolean)
                          .join(", ") || "Logradouro não informado"}
                      </p>
                      {endereco.complemento && (
                        <p className="text-xs text-muted-foreground">
                          Complemento: {endereco.complemento}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {[
                          endereco.bairro,
                          [endereco.cidade, endereco.uf].filter(Boolean).join("/"),
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                      {endereco.cep && (
                        <p className="text-xs text-muted-foreground">
                          CEP: {endereco.cep}
                        </p>
                      )}
                    </div>
                  </section>
                </div>

                {/* Itens Contratados e Resumo de Valores */}
                <section className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden">
                  <div className="p-6 pb-4 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                        <Package className="w-4 h-4 text-primary" />
                        Itens Contratados
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {(aluguel.itens ?? []).length}{" "}
                        {(aluguel.itens ?? []).length === 1
                          ? "item vinculado"
                          : "itens vinculados"}{" "}
                        ({resumoItens.totalUnidades} un. no total)
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-border/60">
                    {(aluguel.itens ?? []).map((item) => {
                      const subtotalLinha =
                        Number(item.precoUnitario ?? 0) *
                        Number(item.quantidade ?? 0);

                      return (
                        <div
                          key={item.id}
                          className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-surface-muted/30 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="bg-primary/10 text-primary p-2 rounded-lg shrink-0">
                              <Package className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">
                                {item.nomeItem}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {item.quantidade}{" "}
                                {item.quantidade === 1 ? "unidade" : "unidades"} ×{" "}
                                {formatarMoeda(item.precoUnitario ?? 0)}
                              </p>
                            </div>
                          </div>

                          <span className="text-sm font-bold text-foreground shrink-0">
                            {formatarMoeda(subtotalLinha)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rodapé Financeiro */}
                  <div className="bg-surface-muted/60 border-t border-border p-6">
                    <div className="max-w-sm ml-auto space-y-2 text-sm">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Subtotal dos itens</span>
                        <span className="font-medium text-foreground">
                          {formatarMoeda(resumoItens.subtotalItens)}
                        </span>
                      </div>

                      {resumoItens.diferencaAjustes !== 0 && (
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>Ajustes (frete / acréscimo / desconto)</span>
                          <span
                            className={`font-medium ${
                              resumoItens.diferencaAjustes < 0
                                ? "text-danger"
                                : "text-foreground"
                            }`}
                          >
                            {resumoItens.diferencaAjustes > 0 ? "+ " : "- "}
                            {formatarMoeda(Math.abs(resumoItens.diferencaAjustes))}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t border-border">
                        <span className="text-base font-bold text-foreground">
                          Valor Total do Contrato
                        </span>
                        <span className="text-2xl font-extrabold text-primary">
                          {formatarMoeda(aluguel.valorTotal ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </>
            )
          )}
        </div>
      </main>

      <ConfirmModal
        isOpen={!!transicaoSelecionada}
        onClose={() => {
          if (atualizandoStatus) return;
          setTransicaoSelecionada(null);
        }}
        onConfirm={handleConfirmarTransicao}
        title={transicaoSelecionada?.label ?? "Confirmar alteração"}
        message={transicaoSelecionada?.descricao ?? ""}
        confirmText={transicaoSelecionada?.label ?? "Confirmar"}
        cancelText="Voltar"
        isDestructive={!!transicaoSelecionada?.destrutiva}
        isLoading={atualizandoStatus}
      />
    </div>
  );
}
