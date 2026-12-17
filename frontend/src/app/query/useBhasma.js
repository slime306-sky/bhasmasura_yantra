import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { convertMarkItDown, convertUniversal, getFormats, getHealth } from "../apis";

export const bhasmaKeys = {
  health: ["bhasma", "health"],
  formats: ["bhasma", "formats"],
};

export const useHealth = () =>
  useQuery({
    queryKey: bhasmaKeys.health,
    queryFn: getHealth,
  });

export const useFormats = () =>
  useQuery({
    queryKey: bhasmaKeys.formats,
    queryFn: getFormats,
  });

export const useMarkItDown = () =>
  useMutation({
    mutationFn: convertMarkItDown,
    onSuccess: (data) => {
      toast.success(`Converted ${data?.filename || "file"} in ${data?.elapsed_ms ?? 0} ms`);
    },
  });

export const useConvertFile = () =>
  useMutation({
    mutationFn: convertUniversal,
    onSuccess: (data) => {
      toast.success(`Converted to ${data?.filename || "output"} (${data?.elapsedMs ?? 0} ms)`);
    },
  });
