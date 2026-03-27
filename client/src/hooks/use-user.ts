import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
};

export function useUser() {
  const { data: user, isLoading } = useQuery<AuthUser>({
    queryKey: ["/api/user"],
    retry: false,
    staleTime: 60 * 1000,
  });

  return { user: user ?? null, isLoading };
}

export function useLogout() {
  const [, navigate] = useLocation();
  return useMutation({
    mutationFn: () => apiRequest("POST", "/api/logout"),
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      queryClient.invalidateQueries();
      navigate("/login");
    },
  });
}
