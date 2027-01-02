import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { login } from "@/services/auth.services";


export function useLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: login,
    onSuccess: () => {
      // Drop anything cached from a previous user
      queryClient.clear();
      toast.add({ title: "Welcome back", type: "success" });
      router.replace("/");
    },
    onError: (error) => {
      toast.add({
        title: "Sign in failed",
        description: error.message,
        type: "error",
      });
    },
  });
}