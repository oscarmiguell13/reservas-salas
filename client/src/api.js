import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

// Junta o token a todos os pedidos, se houver sessão iniciada
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Devolve a mensagem de erro enviada pelo servidor, ou uma genérica
export function errorMessage(err, fallback = 'Ocorreu um erro. Tenta outra vez.') {
  return err.response?.data?.message ?? fallback;
}
