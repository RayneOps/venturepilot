import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Approval } from '@/types'

export function useApprovals(orgId: string | undefined, status?: string) {
  return useQuery({
    queryKey: ['approvals', orgId, status],
    queryFn: () =>
      api.get<Approval[]>(`/approvals/organizations/${orgId}/approvals`, {
        params: status ? { status } : undefined,
      }).then(r => r.data),
    enabled: !!orgId,
    refetchInterval: 30_000,
  })
}

export function useDecideApproval(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ approvalId, decision, reason }: { approvalId: string; decision: 'approved' | 'rejected'; reason?: string }) =>
      api.post(`/approvals/organizations/${orgId}/approvals/${approvalId}/decide`, { decision, reason }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['approvals', orgId] }),
  })
}
