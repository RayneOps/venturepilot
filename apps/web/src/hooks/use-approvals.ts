import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Approval } from '@/types'

// NOTE: the backend approvals router (services/api/routers/approvals.py) is
// mounted at `/approvals` and takes `org_id` as a query parameter — there is
// no `/approvals/organizations/{org_id}/approvals` route. The decide endpoint
// also expects `{ approved: boolean, rejection_reason?: string }`, not
// `{ decision, reason }`.

export function useApprovals(orgId: string | undefined, status?: string) {
  return useQuery({
    queryKey: ['approvals', orgId, status],
    queryFn: () =>
      api.get<Approval[]>('/approvals/', {
        params: { org_id: orgId, ...(status ? { status } : {}) },
      }).then(r => r.data),
    enabled: !!orgId,
    refetchInterval: 30_000,
  })
}

export function useDecideApproval(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      approvalId,
      approved,
      rejectionReason,
    }: { approvalId: string; approved: boolean; rejectionReason?: string }) =>
      api.post(
        `/approvals/${approvalId}/decide`,
        { approved, rejection_reason: rejectionReason },
        { params: { org_id: orgId } }
      ).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['approvals', orgId] }),
  })
}
