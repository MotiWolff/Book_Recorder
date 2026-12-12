import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BookPatch, NewBook, SearchResult, ShelfBook } from "../../shared/types.ts";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: (n, err) => !(err instanceof ApiError && err.status < 500) && n < 2 },
  },
});

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (res.status === 401 && path !== "/auth/login") {
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: () => request<{ authenticated: boolean; authRequired: boolean }>("/auth/me"),
  });

export const useBooks = () => useQuery({ queryKey: ["books"], queryFn: () => request<ShelfBook[]>("/books") });

export const useSearch = (q: string) =>
  useQuery({
    queryKey: ["search", q],
    queryFn: ({ signal }) => request<SearchResult[]>(`/search?q=${encodeURIComponent(q)}`, { signal }),
    enabled: q.trim().length >= 2,
    retry: false,
    staleTime: 5 * 60_000,
  });

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (password: string) =>
      request("/auth/login", { method: "POST", body: JSON.stringify({ password }) }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => request("/auth/logout", { method: "POST" }),
    onSuccess: () => qc.clear(),
  });
}

export function useAddBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (book: NewBook) => request<ShelfBook>("/books", { method: "POST", body: JSON.stringify(book) }),
    onSuccess: (b) => qc.setQueryData<ShelfBook[]>(["books"], (old) => [b, ...(old ?? [])]),
  });
}

export function useUpdateBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: BookPatch }) =>
      request<ShelfBook>(`/books/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
    onSuccess: (b) => qc.setQueryData<ShelfBook[]>(["books"], (old) => old?.map((x) => (x.id === b.id ? b : x))),
  });
}

export function useUploadCover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, image }: { id: number; image: Blob }) =>
      request<ShelfBook>(`/books/${id}/cover`, { method: "PUT", body: image, headers: { "Content-Type": image.type } }),
    onSuccess: (b) => qc.setQueryData<ShelfBook[]>(["books"], (old) => old?.map((x) => (x.id === b.id ? b : x))),
  });
}

export function useDeleteBook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => request(`/books/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => qc.setQueryData<ShelfBook[]>(["books"], (old) => old?.filter((x) => x.id !== id)),
  });
}
