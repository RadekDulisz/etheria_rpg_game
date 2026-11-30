import axios from 'axios';

const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:3000/api' : '/api';

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? defaultApiUrl,
  withCredentials: true,
});

