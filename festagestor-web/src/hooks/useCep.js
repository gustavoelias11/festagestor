import { useCallback, useRef, useState } from "react";
import { enderecoService } from "../services/enderecoService";

const MENSAGEM_CEP_INVALIDO =
  "CEP inválido. Verifique os 8 dígitos ou preencha o endereço manualmente.";
const MENSAGEM_FALHA_BUSCA =
  "Não foi possível encontrar o endereço para este CEP. Preencha os campos manualmente.";

/**
 * Hook que encapsula a busca de endereço pelo CEP (via backend -> ViaCEP).
 * Deve ser disparado no onBlur do campo de CEP, evitando requisições a cada tecla.
 * Retorna o endereço encontrado ou null em caso de erro (permitindo preenchimento manual).
 */
export function useCep() {
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erroCep, setErroCep] = useState("");
  const ultimoCepBuscado = useRef(null);

  const limparErroCep = useCallback(() => setErroCep(""), []);

  const buscarCep = useCallback(async (cepDigitado) => {
    const cep = (cepDigitado ?? "").replace(/\D/g, "");

    if (cep.length === 0) {
      setErroCep("");
      return null;
    }

    if (cep.length !== 8) {
      ultimoCepBuscado.current = null;
      setErroCep(MENSAGEM_CEP_INVALIDO);
      return null;
    }

    // Evita repetir a mesma requisição quando o usuário sai do campo sem alterar o CEP
    if (ultimoCepBuscado.current === cep) {
      return null;
    }

    setBuscandoCep(true);
    setErroCep("");
    try {
      const endereco = await enderecoService.consultarCep(cep);
      ultimoCepBuscado.current = cep;
      return {
        logradouro: endereco?.logradouro ?? "",
        bairro: endereco?.bairro ?? "",
        cidade: endereco?.cidade ?? "",
        uf: endereco?.uf ?? "",
      };
    } catch (error) {
      console.error("Erro ao consultar CEP:", error);
      ultimoCepBuscado.current = null;
      setErroCep(MENSAGEM_FALHA_BUSCA);
      return null;
    } finally {
      setBuscandoCep(false);
    }
  }, []);

  const resetarCep = useCallback(() => {
    ultimoCepBuscado.current = null;
    setErroCep("");
  }, []);

  return { buscarCep, buscandoCep, erroCep, limparErroCep, resetarCep };
}
