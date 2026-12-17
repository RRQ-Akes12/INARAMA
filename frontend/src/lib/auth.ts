// Session hooks INARAMA: cookie httpOnly (backend /api/auth/*), cache react-query
// dibersihkan lewat lib/session pada batas sesi.
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "./api";
import { beginSession, endSession } from "./session";
import type { LoginResponse, UserPublic } from "./types";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<UserPublic>("/auth/me"),
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export async function login(email: string, password: string): Promise<UserPublic> {
  const res = await apiPost<LoginResponse>("/auth/login", { email, password });
  beginSession();
  return res.user;
}

export function useLogout() {
  return useMutation({
    mutationFn: () => endSession("/login"),
  });
}
