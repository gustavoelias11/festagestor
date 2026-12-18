import axios from "axios";

export const TOKEN_STORAGE_KEY = "@Festagestor:token";

export function verificarTokenValido(token) {
  if (!token || typeof token !== "string") return false;

  const partes = token.split(".");
  if (partes.length !== 3) return true;

  try {
    const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 > Date.now();
    }
    return true;
  } catch {
    return true;
  }
}

export const api = axios.create({
  baseURL: "http://localhost:8080",
});

// Interceptor de Requisição: anexa o token JWT em todas as chamadas autenticadas
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Interceptor de Resposta: limpa sessão expirada e redireciona para o Login automaticamente
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const urlRequisicao = error.config?.url ?? "";
    const ehRotaLogin = urlRequisicao.includes("/login");

    if (!ehRotaLogin && (status === 401 || status === 403)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (typeof window !== "undefined" && window.location.pathname !== "/") {
        window.location.replace("/");
      }
    }

    return Promise.reject(error);
  },
);
