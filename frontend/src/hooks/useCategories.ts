import { useQuery } from "@tanstack/react-query";
import { getCategories } from "@/api/categories";
import { queryKeys } from "@/lib/queryKeys";

export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories.all(),
    queryFn: getCategories,
    staleTime: Infinity,
  });
}
