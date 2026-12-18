export function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor);
}

export function mascararMoeda(valorDigitado) {
  if (!valorDigitado) return "";

  const apenasNumeros = valorDigitado.replace(/\D/g, "");
  const valorDecimal = Number(apenasNumeros) / 100;

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valorDecimal);
}

const LABELS_TIPO_ITEM = {
  brinquedo: "Brinquedo",
  decoracao: "Decoração",
};

const LABELS_STATUS_ITEM = {
  DISPONIVEL: "Disponível",
  ALUGADO: "Alugado",
  MANUTENCAO: "Manutenção",
};

export function formatarTipoItem(tipo) {
  if (!tipo) return "Não definido";
  return LABELS_TIPO_ITEM[tipo.toLowerCase()] ?? tipo.charAt(0).toUpperCase() + tipo.slice(1);
}

export function formatarStatusItem(status) {
  if (!status) return "Não definido";
  return LABELS_STATUS_ITEM[status.toUpperCase()] ?? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

export function formatarDataHora(valorIso) {
  if (!valorIso) return "—";
  const data = new Date(valorIso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

export function formatarDataCurta(valorIso) {
  if (!valorIso) return "—";
  const data = new Date(valorIso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);
}

export function formatarHora(valorIso) {
  if (!valorIso) return "—";
  const data = new Date(valorIso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

export function converterMoedaParaNumero(valorMascarado) {
  if (typeof valorMascarado === "number") {
    return Number.isFinite(valorMascarado) ? valorMascarado : 0;
  }
  const digitos = (valorMascarado ?? "").toString().replace(/\D/g, "");
  if (!digitos) return 0;
  return Number(digitos) / 100;
}

export function obterIniciais(nome) {
  if (!nome) return "?";
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 1) return partes[0].charAt(0).toUpperCase();
  return (partes[0].charAt(0) + partes[partes.length - 1].charAt(0)).toUpperCase();
}

export function apenasDigitos(valor) {
  return (valor ?? "").toString().replace(/\D/g, "");
}

export function validarCpf(cpfDigitado) {
  const cpf = apenasDigitos(cpfDigitado);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const calcularDigito = (base, pesoInicial) => {
    const soma = base
      .split("")
      .reduce((acc, numero, index) => acc + Number(numero) * (pesoInicial - index), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  const primeiroDigito = calcularDigito(cpf.slice(0, 9), 10);
  const segundoDigito = calcularDigito(cpf.slice(0, 10), 11);

  return primeiroDigito === Number(cpf[9]) && segundoDigito === Number(cpf[10]);
}

/**
 * Normaliza os erros retornados pela API (lista de campos ou { mensagem }) em uma lista de textos.
 */
export function normalizarErrosBackend(errosBackend) {
  if (!errosBackend) return [];
  if (Array.isArray(errosBackend)) {
    return errosBackend.map((erro, index) => ({
      id: erro.campo ?? index,
      texto: erro.campo ? `O campo ${erro.campo}: ${erro.mensagem}` : String(erro.mensagem ?? erro),
    }));
  }
  if (typeof errosBackend === "object" && errosBackend.mensagem) {
    return [{ id: "mensagem", texto: errosBackend.mensagem }];
  }
  return [{ id: "erro", texto: String(errosBackend) }];
}