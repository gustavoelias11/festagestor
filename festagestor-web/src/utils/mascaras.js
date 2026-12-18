/**
 * Máscaras reutilizáveis da aplicação (formato react-imask).
 * Telefone aceita fixo (8 dígitos) e celular (9 dígitos) automaticamente.
 */
export const MASCARAS = {
  cpf: "000.000.000-00",
  telefone: [{ mask: "(00) 0000-0000" }, { mask: "(00) 00000-0000" }],
  cep: "00000-000",
};
