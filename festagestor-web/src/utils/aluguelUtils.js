import { converterMoedaParaNumero } from "./formatters";

export const STATUS_ALUGUEL = {
  PENDENTE: "PENDENTE",
  CONFIRMADO: "CONFIRMADO",
  MONTADO: "MONTADO",
  FINALIZADO: "FINALIZADO",
  CANCELADO: "CANCELADO",
};

export const LABELS_STATUS_ALUGUEL = {
  PENDENTE: "Pendente",
  CONFIRMADO: "Confirmado",
  MONTADO: "Montado",
  FINALIZADO: "Finalizado",
  CANCELADO: "Cancelado",
};

export function formatarStatusAluguel(status) {
  if (!status) return "Não definido";
  return LABELS_STATUS_ALUGUEL[status] ?? status;
}

export function obterEstiloBadgeStatusAluguel(status) {
  switch (status) {
    case STATUS_ALUGUEL.PENDENTE:
      return "bg-warning text-white border-transparent";
    case STATUS_ALUGUEL.CONFIRMADO:
      return "bg-confirmed text-white border-transparent";
    case STATUS_ALUGUEL.MONTADO:
      return "bg-primary text-white border-transparent";
    case STATUS_ALUGUEL.FINALIZADO:
      return "bg-success text-white border-transparent";
    case STATUS_ALUGUEL.CANCELADO:
      return "bg-danger text-white border-transparent";
    default:
      return "bg-surface-muted text-foreground border-transparent";
  }
}

/**
 * Retorna apenas as transições de status permitidas pelas regras de negócio
 * definidas em Aluguel.java no backend Spring Boot.
 */
export function obterTransicoesPermitidasAluguel(statusAtual) {
  switch (statusAtual) {
    case STATUS_ALUGUEL.PENDENTE:
      return [
        {
          novoStatus: STATUS_ALUGUEL.CONFIRMADO,
          label: "Confirmar Aluguel",
          descricao:
            "Confirma a reserva do contrato junto ao cliente para a data agendada.",
          variante: "confirmed",
          destrutiva: false,
        },
        {
          novoStatus: STATUS_ALUGUEL.CANCELADO,
          label: "Cancelar Aluguel",
          descricao:
            "Cancela o contrato de aluguel e libera os itens vinculados no estoque.",
          variante: "danger",
          destrutiva: true,
        },
      ];
    case STATUS_ALUGUEL.CONFIRMADO:
      return [
        {
          novoStatus: STATUS_ALUGUEL.MONTADO,
          label: "Iniciar Montagem",
          descricao:
            "Registra que os brinquedos/decorações foram entregues e montados no local (itens passam para Alugado).",
          variante: "primary",
          destrutiva: false,
        },
        {
          novoStatus: STATUS_ALUGUEL.FINALIZADO,
          label: "Finalizar Aluguel",
          descricao:
            "Encerra o contrato após a retirada e devolve os itens para Disponível.",
          variante: "success",
          destrutiva: false,
        },
        {
          novoStatus: STATUS_ALUGUEL.CANCELADO,
          label: "Cancelar Aluguel",
          descricao:
            "Cancela o contrato de aluguel e libera os itens vinculados no estoque.",
          variante: "danger",
          destrutiva: true,
        },
      ];
    case STATUS_ALUGUEL.MONTADO:
      return [
        {
          novoStatus: STATUS_ALUGUEL.FINALIZADO,
          label: "Finalizar Aluguel",
          descricao:
            "Registra a desmontagem/retirada dos itens e conclui o contrato (itens voltam para Disponível).",
          variante: "success",
          destrutiva: false,
        },
        {
          novoStatus: STATUS_ALUGUEL.CANCELADO,
          label: "Cancelar Aluguel",
          descricao:
            "Cancela o contrato de aluguel e retorna os itens vinculados para Disponível.",
          variante: "danger",
          destrutiva: true,
        },
      ];
    default:
      return [];
  }
}

function arredondarMoeda(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Função pura de cálculo financeiro do contrato de aluguel.
 * Espelha exatamente a fórmula de Aluguel.calcularValorTotal() no backend:
 * subtotalItens + valorAcrescimo + valorFrete - valorDesconto
 */
export function calcularTotaisAluguel({
  itens = [],
  valorFrete = 0,
  valorAcrescimo = 0,
  valorDesconto = 0,
} = {}) {
  const frete = arredondarMoeda(Math.max(0, converterMoedaParaNumero(valorFrete)));
  const acrescimo = arredondarMoeda(
    Math.max(0, converterMoedaParaNumero(valorAcrescimo)),
  );
  const desconto = arredondarMoeda(
    Math.max(0, converterMoedaParaNumero(valorDesconto)),
  );

  let subtotalBruto = 0;
  let totalUnidades = 0;

  for (const entrada of itens) {
    const preco = Number(entrada.precoUnitario ?? entrada.precoAluguel ?? 0);
    const qtd = Math.max(0, Number(entrada.quantidade ?? 0));
    subtotalBruto += preco * qtd;
    totalUnidades += qtd;
  }

  const subtotalItens = arredondarMoeda(subtotalBruto);
  const totalAntesDesconto = arredondarMoeda(subtotalItens + frete + acrescimo);
  const valorTotal = arredondarMoeda(totalAntesDesconto - desconto);

  return {
    subtotalItens,
    totalItensDistintos: itens.length,
    totalUnidades,
    valorFrete: frete,
    valorAcrescimo: acrescimo,
    valorDesconto: desconto,
    totalAntesDesconto,
    valorTotal,
    descontoExcedeTotal: desconto > totalAntesDesconto,
  };
}

/**
 * Calcula a duração legível entre duas datas ISO (entrega e retirada).
 */
export function calcularDuracaoEvento(dataEntregaIso, dataRetiradaIso) {
  if (!dataEntregaIso || !dataRetiradaIso) return null;
  const inicio = new Date(dataEntregaIso);
  const fim = new Date(dataRetiradaIso);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) return null;

  const diffMs = fim.getTime() - inicio.getTime();
  if (diffMs <= 0) return null;

  const totalMinutos = Math.floor(diffMs / 60000);
  const dias = Math.floor(totalMinutos / (60 * 24));
  const horas = Math.floor((totalMinutos % (60 * 24)) / 60);
  const minutos = totalMinutos % 60;

  const partes = [];
  if (dias > 0) partes.push(`${dias} ${dias === 1 ? "dia" : "dias"}`);
  if (horas > 0) partes.push(`${horas}h`);
  if (dias === 0 && minutos > 0) partes.push(`${minutos}min`);

  return partes.join(" e ") || "Menos de 1 minuto";
}

/**
 * Classifica temporalmente um aluguel em relação ao momento atual.
 */
export function obterSituacaoTemporalAluguel(aluguel, agora = new Date()) {
  if (!aluguel) return { chave: "historico", rotulo: "" };

  if (
    aluguel.status === STATUS_ALUGUEL.FINALIZADO ||
    aluguel.status === STATUS_ALUGUEL.CANCELADO
  ) {
    return {
      chave: "historico",
      rotulo:
        aluguel.status === STATUS_ALUGUEL.FINALIZADO ? "Concluído" : "Cancelado",
    };
  }

  const entrega = new Date(aluguel.dataEntrega);
  const retirada = new Date(aluguel.dataRetirada);

  if (!Number.isNaN(entrega.getTime()) && !Number.isNaN(retirada.getTime())) {
    if (agora >= entrega && agora <= retirada) {
      return { chave: "em_andamento", rotulo: "Em andamento agora" };
    }

    if (agora > retirada) {
      return { chave: "pendente_retorno", rotulo: "Aguardando finalização" };
    }

    const inicioHoje = new Date(
      agora.getFullYear(),
      agora.getMonth(),
      agora.getDate(),
    );
    const inicioEntrega = new Date(
      entrega.getFullYear(),
      entrega.getMonth(),
      entrega.getDate(),
    );
    const diffDias = Math.round(
      (inicioEntrega.getTime() - inicioHoje.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDias === 0) return { chave: "futuro", rotulo: "Entrega hoje" };
    if (diffDias === 1) return { chave: "futuro", rotulo: "Entrega amanhã" };
    return { chave: "futuro", rotulo: `Em ${diffDias} dias` };
  }

  return { chave: "futuro", rotulo: "" };
}

/**
 * Avalia preventivamente se itens com o mesmo nome possuem reservas conflitantes
 * no intervalo [dataEntregaIso, dataRetiradaIso] entre os aluguéis não cancelados.
 */
export function mapearOcupacaoItensNoPeriodo(
  catalogoItens = [],
  alugueis = [],
  dataEntregaIso,
  dataRetiradaIso,
) {
  const mapa = new Map();
  if (!dataEntregaIso || !dataRetiradaIso) return mapa;

  const inicioNovo = new Date(dataEntregaIso);
  const fimNovo = new Date(dataRetiradaIso);
  if (
    Number.isNaN(inicioNovo.getTime()) ||
    Number.isNaN(fimNovo.getTime()) ||
    fimNovo <= inicioNovo
  ) {
    return mapa;
  }

  // Conta quantas unidades disponíveis no catálogo existem por nome
  const unidadesPorNome = new Map();
  for (const item of catalogoItens) {
    if (item.status === "MANUTENCAO") continue;
    const chave = (item.nome ?? "").trim().toLowerCase();
    unidadesPorNome.set(chave, (unidadesPorNome.get(chave) ?? 0) + 1);
  }

  // Conta quantos registros daquele nome aparecem em aluguéis ativos com sobreposição de horário
  const reservadosPorNome = new Map();
  for (const aluguel of alugueis) {
    if (aluguel.status === STATUS_ALUGUEL.CANCELADO) continue;
    const entregaExistente = new Date(aluguel.dataEntrega);
    const retiradaExistente = new Date(aluguel.dataRetirada);
    if (
      Number.isNaN(entregaExistente.getTime()) ||
      Number.isNaN(retiradaExistente.getTime())
    ) {
      continue;
    }

    const sobrepoe =
      entregaExistente <= fimNovo && retiradaExistente >= inicioNovo;
    if (!sobrepoe) continue;

    for (const itemAluguel of aluguel.itens ?? []) {
      const chave = (itemAluguel.nomeItem ?? "").trim().toLowerCase();
      reservadosPorNome.set(chave, (reservadosPorNome.get(chave) ?? 0) + 1);
    }
  }

  for (const item of catalogoItens) {
    const chave = (item.nome ?? "").trim().toLowerCase();
    const totalUnidades = unidadesPorNome.get(chave) ?? 0;
    const reservados = reservadosPorNome.get(chave) ?? 0;

    if (reservados > 0) {
      mapa.set(item.id, {
        reservados,
        totalUnidades,
        esgotadoCerto: totalUnidades <= 1 || reservados >= totalUnidades,
      });
    }
  }

  return mapa;
}
