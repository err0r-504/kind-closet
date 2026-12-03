import { useMutation } from "@tanstack/react-query";

import { acceptInventory, issueInventory } from "@/api/exchangePoints";
import type { InventoryOperationRequest } from "@/types/api-aliases";

export type InventoryOperationKind = "accept" | "issue";

export type InventoryOperationVariables = {
  pointId: string;
  data: InventoryOperationRequest;
};

export function useAcceptInventoryMutation() {
  return useMutation({
    mutationFn: ({ pointId, data }: InventoryOperationVariables) =>
      acceptInventory(pointId, data),
  });
}

export function useIssueInventoryMutation() {
  return useMutation({
    mutationFn: ({ pointId, data }: InventoryOperationVariables) =>
      issueInventory(pointId, data),
  });
}
