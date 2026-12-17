import axiosClient from "./axiosClient";

export const getHealth = () => axiosClient.get("/api/health", { skipErrorToast: true });

export const getFormats = () => axiosClient.get("/api/convert/formats", { skipErrorToast: true });

export const convertMarkItDown = ({ file, onProgress }) => {
  const form = new FormData();
  form.append("file", file);
  return axiosClient.post("/api/markitdown/convert", form, {
    onUploadProgress: (e) => {
      if (e.total && onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });
};

export const convertUniversal = async ({ file, targetFormat, onProgress }) => {
  const form = new FormData();
  form.append("file", file);
  form.append("target_format", targetFormat);
  const res = await axiosClient.post("/api/convert", form, {
    responseType: "blob",
    fullResponse: true,
    onUploadProgress: (e) => {
      if (e.total && onProgress) onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });
  const headers = res.headers || {};
  return {
    blob: res.data,
    filename: headers["x-output-filename"] || `converted.${targetFormat}`,
    elapsedMs: Number(headers["x-elapsed-ms"] || 0),
  };
};
