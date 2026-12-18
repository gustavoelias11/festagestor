import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  Navigation,
  Package,
  RotateCcw,
  Truck,
} from "lucide-react";
import {
  formatarDataCurta,
  formatarHora,
} from "../../../utils/formatters";
import {
  encontrarProximaOperacaoAgendada,
  formatarStatusAluguel,
  gerarParadasRoteiroDia,
  gerarUrlGoogleMaps,
  obterEstiloBadgeStatusAluguel,
  paraChaveDataLocal,
} from "../../../utils/aluguelUtils";

function somarDiasChave(chaveBase, deltaDias) {
  const [ano, mes, dia] = chaveBase.split("-").map(Number);
  const d = new Date(ano, mes - 1, dia + deltaDias);
  return paraChaveDataLocal(d);
}

function obterProximoSabadoChave(hoje = new Date()) {
  const diaSemana = hoje.getDay(); // 6 = Sábado
  const diasAteSabado = diaSemana === 6 ? 0 : 6 - diaSemana;
  const sabado = new Date(
    hoje.getFullYear(),
    hoje.getMonth(),
    hoje.getDate() + diasAteSabado,
  );
  return paraChaveDataLocal(sabado);
}

function formatarCabecalhoData(chaveData) {
  if (!chaveData) return "";
  const [ano, mes, dia] = chaveData.split("-").map(Number);
  const data = new Date(ano, mes - 1, dia);
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(data);
}

export function RoteiroOperacionalDia({
  alugueis = [],
  loading = false,
  onSolicitarAcaoStatus,
}) {
  const navigate = useNavigate();

  const chaveHoje = useMemo(() => paraChaveDataLocal(new Date()), []);
  const chaveAmanha = useMemo(() => somarDiasChave(chaveHoje, 1), [chaveHoje]);
  const chaveSabado = useMemo(() => obterProximoSabadoChave(new Date()), []);

  const [dataSelecionada, setDataSelecionada] = useState(chaveHoje);

  const paradas = useMemo(
    () => gerarParadasRoteiroDia(alugueis, dataSelecionada),
    [alugueis, dataSelecionada],
  );

  const resumoDia = useMemo(() => {
    let entregas = 0;
    let retiradas = 0;
    let concluidas = 0;
    for (const p of paradas) {
      if (p.tipo === "ENTREGA") entregas += 1;
      else retiradas += 1;
      if (p.concluida) concluidas += 1;
    }
    return { entregas, retiradas, concluidas, total: paradas.length };
  }, [paradas]);

  const proximaOperacao = useMemo(() => {
    if (paradas.length > 0) return null;
    return encontrarProximaOperacaoAgendada(alugueis, new Date());
  }, [alugueis, paradas.length]);

  const obterEstiloBotaoAcao = (variante) => {
    switch (variante) {
      case "confirmed":
        return "bg-confirmed text-white hover:bg-confirmed/90";
      case "primary":
        return "bg-primary text-white hover:bg-primary/90";
      case "success":
        return "bg-success text-white hover:bg-success/90";
      default:
        return "bg-primary text-white hover:bg-primary/90";
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface shadow-sm mb-8 overflow-hidden">
      {/* Cabeçalho + Controles de Data */}
      <div className="p-5 sm:p-6 border-b border-border/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Navigation className="w-5 h-5 text-primary" />
              Roteiro Operacional do Dia
            </h2>
            {!loading && resumoDia.total > 0 && (
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {resumoDia.concluidas}/{resumoDia.total} concluídas
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1 capitalize">
            {formatarCabecalhoData(dataSelecionada)} — linha cronológica de montagens e retiradas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Atalhos rápidos */}
          <div className="inline-flex rounded-lg bg-surface-muted p-1 gap-1">
            <button
              type="button"
              onClick={() => setDataSelecionada(chaveHoje)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dataSelecionada === chaveHoje
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setDataSelecionada(chaveAmanha)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dataSelecionada === chaveAmanha
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Amanhã
            </button>
            {chaveSabado !== chaveHoje && chaveSabado !== chaveAmanha && (
              <button
                type="button"
                onClick={() => setDataSelecionada(chaveSabado)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  dataSelecionada === chaveSabado
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Sábado
              </button>
            )}
          </div>

          {/* Navegação dia a dia */}
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-label="Dia anterior"
              onClick={() =>
                setDataSelecionada((atual) => somarDiasChave(atual, -1))
              }
              className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              aria-label="Escolher data do roteiro"
              value={dataSelecionada}
              onChange={(e) => {
                if (e.target.value) setDataSelecionada(e.target.value);
              }}
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              type="button"
              aria-label="Próximo dia"
              onClick={() =>
                setDataSelecionada((atual) => somarDiasChave(atual, 1))
              }
              className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-input bg-background text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Corpo da Timeline Cronológica */}
      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-24 rounded-xl bg-surface-muted" />
            <div className="h-24 rounded-xl bg-surface-muted" />
          </div>
        ) : paradas.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 py-10 px-4 text-center">
            <div className="bg-primary/10 text-primary p-3 rounded-full mb-3">
              <CalendarClock className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              Nenhuma entrega ou retirada programada para esta data
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-md">
              Use os botões acima para avançar para o fim de semana ou agende um novo contrato.
            </p>

            {proximaOperacao && proximaOperacao.chaveData !== dataSelecionada && (
              <button
                type="button"
                onClick={() => setDataSelecionada(proximaOperacao.chaveData)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                Próxima parada: {proximaOperacao.tipo} em{" "}
                {formatarDataCurta(proximaOperacao.data)} às{" "}
                {formatarHora(proximaOperacao.data)} (
                {proximaOperacao.aluguel.nomeCliente}) — Ir para a data
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Resumo rápido do dia */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 text-primary px-2.5 py-1 font-semibold">
                <Truck className="w-3.5 h-3.5" />
                {resumoDia.entregas}{" "}
                {resumoDia.entregas === 1 ? "Montagem" : "Montagens"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-warning/10 text-warning px-2.5 py-1 font-semibold">
                <RotateCcw className="w-3.5 h-3.5" />
                {resumoDia.retiradas}{" "}
                {resumoDia.retiradas === 1 ? "Retirada" : "Retiradas"}
              </span>
            </div>

            {/* Lista vertical com linha cronológica */}
            <ol className="relative border-l-2 border-primary/25 ml-3 space-y-5 pl-6 py-1">
              {paradas.map((parada) => {
                const { aluguel } = parada;
                const ehEntrega = parada.tipo === "ENTREGA";
                const end = aluguel.endereco ?? {};
                const enderecoCompleto = [
                  [end.logradouro, end.numero].filter(Boolean).join(", "),
                  end.bairro,
                  [end.cidade, end.uf].filter(Boolean).join("/"),
                ]
                  .filter(Boolean)
                  .join(" • ");

                const urlMaps = gerarUrlGoogleMaps(end);

                return (
                  <li key={parada.idParada} className="relative">
                    {/* Marcador na linha do tempo */}
                    <span
                      className={`absolute -left-[35px] top-3 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-surface ${
                        parada.concluida
                          ? "bg-success text-white"
                          : ehEntrega
                            ? "bg-primary text-white"
                            : "bg-warning text-white"
                      }`}
                    >
                      {parada.concluida ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : ehEntrega ? (
                        <Truck className="w-3.5 h-3.5" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                    </span>

                    <div
                      className={`rounded-xl border p-4 transition-colors ${
                        parada.concluida
                          ? "border-border/70 bg-surface-muted/40 opacity-85"
                          : "border-border bg-background/50 hover:border-primary/40"
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Bloco esquerdo: Horário + Cliente + Endereço + Itens */}
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-foreground text-surface px-2.5 py-0.5 text-xs font-bold">
                              <Clock className="w-3 h-3" />
                              {formatarHora(parada.horarioIso)}
                            </span>

                            <span
                              className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                                ehEntrega
                                  ? "bg-primary/10 text-primary"
                                  : "bg-warning/15 text-warning"
                              }`}
                            >
                              {parada.tituloMissao}
                            </span>

                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${obterEstiloBadgeStatusAluguel(
                                aluguel.status,
                              )}`}
                            >
                              {formatarStatusAluguel(aluguel.status)}
                            </span>

                            <span className="text-xs text-muted-foreground font-medium">
                              Contrato #{aluguel.id}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-base font-bold text-foreground">
                              {aluguel.nomeCliente}
                            </h3>
                            <p className="text-xs text-muted-foreground flex items-start gap-1.5 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                              <span>{enderecoCompleto || "Endereço não informado"}</span>
                            </p>
                          </div>

                          {/* Chips de itens da parada */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {(aluguel.itens ?? []).map((item) => (
                              <span
                                key={item.id}
                                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-foreground"
                              >
                                <Package className="w-3 h-3 text-primary shrink-0" />
                                <span>{item.nomeItem}</span>
                                <span className="text-muted-foreground">
                                  ({item.quantidade}x)
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Bloco direito: Botões de ação de campo (Maps, Contrato, Status 1-clique) */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {urlMaps && (
                            <a
                              href={urlMaps}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              Abrir Rota
                              <ExternalLink className="w-3 h-3 opacity-75" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => navigate(`/alugueis/${aluguel.id}`)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-surface px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                            Contrato
                          </button>

                          {parada.concluida ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-success/10 border border-success/30 px-3 py-2 text-xs font-semibold text-success">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {parada.rotuloConcluida}
                            </span>
                          ) : (
                            parada.acaoRapida && (
                              <button
                                type="button"
                                onClick={() =>
                                  onSolicitarAcaoStatus(aluguel, parada.acaoRapida)
                                }
                                className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer ${obterEstiloBotaoAcao(
                                  parada.acaoRapida.variante,
                                )}`}
                              >
                                {parada.acaoRapida.label}
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
