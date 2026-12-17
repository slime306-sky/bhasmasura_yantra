import axios from "axios";
import { toast } from "react-toastify";

export const getApiBase = () => {
  const p = window.location.pathname;
  return p.endsWith("/") ? p.slice(0, -1) : p;
};

const axiosClient = axios.create({
  timeout: 180000,
  withCredentials: true,
});

axiosClient.interceptors.request.use((config) => {
  if (!config.baseURL) config.baseURL = getApiBase();
  if (config.data instanceof FormData) delete config.headers["Content-Type"];
  return config;
});

async function extractBlobError(data) {
  if (!(data instanceof Blob)) return null;
  try {
    const parsed = JSON.parse(await data.text());
    return parsed?.detail || parsed?.message || null;
  } catch {
    return null;
  }
}

axiosClient.interceptors.response.use(
  (response) => (response.config.fullResponse ? response : response.data),
  async (error) => {
    const config = error.config ?? {};
    const status = error.response?.status;
    let message = error.response?.data?.detail || error.response?.data?.message;
    if (!message && error.response?.data instanceof Blob) {
      message = await extractBlobError(error.response.data);
    }
    if (!message) message = error.message || "Conversion failed.";
    if (!config.skipErrorToast) {
      toast.error(message, { toastId: `${status}-${message}` });
    }
    return Promise.reject({ status, message, data: error.response?.data });
  },
);

export default axiosClient;
