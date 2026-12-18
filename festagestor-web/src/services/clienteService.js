import { api } from './api';

export const clienteService = {
    listar: async () => {
        const response = await api.get('/clientes');
        return response.data;
    },

    cadastrar: async (dadosCliente) => {
        const response = await api.post('/clientes', dadosCliente);
        return response.data;
    },

    atualizar: async (id, dadosAtualizacaoCliente) => {
        const response = await api.put(`/clientes/${id}`, dadosAtualizacaoCliente);
        return response.data;
    },

    deletar: async (id) => {
        const response = await api.delete(`/clientes/${id}`);
        return response.data;
    },
}
