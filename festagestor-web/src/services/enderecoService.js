import { api } from './api';

export const enderecoService = {
    consultarCep: async (cep) => {
        const response = await api.get(`/enderecos/consulta-cep/${cep}`);
        return response.data;
    },
}
