import axios from 'axios';

// Client Axios préconfiguré avec l'URL du Backend Express
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // Annule la requête si le serveur met plus de 10s à répondre
});

// Intercepteur pour capter les erreurs globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('❌ Erreur API Backend :', error.response?.data?.message || error.message);
    return Promise.reject(error);
  }
);

export default api;