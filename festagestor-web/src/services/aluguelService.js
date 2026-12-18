import { api } from "./api";

export const atualizarStatusAluguel = async (id, novoStatus) => {
  let rota;
  switch (novoStatus) {
    case "CONFIRMADO":
      rota = `/alugueis/${id}/confirmar`;
      break;
    case "MONTADO":
      rota = `/alugueis/${id}/montagem`;
      break;
    case "FINALIZADO":
      rota = `/alugueis/${id}/finalizar`;
      break;
    case "CANCELADO":
      rota = `/alugueis/${id}/cancelar`;
      break;
    default:
      throw new Error("Status inválido");
  }
  const response = await api.patch(rota);
  return response.data;
};

export const listarAlugueisRecentes = async () => {
  const response = await api.get("/alugueis?sort=dataEntrega,desc");
  return response.data.content;
};

export const aluguelService = {
  listarPaginado: async ({ page = 0, size = 100, sort = "dataEntrega,desc" } = {}) => {
    const response = await api.get("/alugueis", {
      params: { page, size, sort },
    });
    return response.data;
  },

  listarTodos: async () => {
    const primeiraPagina = await api.get("/alugueis", {
      params: { page: 0, size: 100, sort: "dataEntrega,desc" },
    });
    const dados = primeiraPagina.data;
    if (!dados || dados.totalPages <= 1) {
      return dados?.content ?? [];
    }

    const promessasRestantes = [];
    for (let pagina = 1; pagina < dados.totalPages; pagina += 1) {
      promessasRestantes.push(
        api.get("/alugueis", {
          params: { page: pagina, size: 100, sort: "dataEntrega,desc" },
        }),
      );
    }

    const respostasRestantes = await Promise.all(promessasRestantes);
    const acumulados = [...(dados.content ?? [])];
    respostasRestantes.forEach((resp) => {
      if (resp.data?.content) {
        acumulados.push(...resp.data.content);
      }
    });
    return acumulados;
  },

  buscarPorId: async (id) => {
    const response = await api.get(`/alugueis/${id}`);
    return response.data;
  },

  cadastrar: async (dadosAluguel) => {
    const response = await api.post("/alugueis", dadosAluguel);
    return response.data;
  },

  atualizarStatus: atualizarStatusAluguel,
};
