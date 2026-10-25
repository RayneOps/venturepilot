import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { OrgAgent } from '@/types'

// NOTE: the backend agents router (services/api/routers/agents.py) is mounted
// at `/agents` and takes `org_id` as a query parameter — there is no
// `/agents/organizations/{org_id}/agents` route. The enable endpoint body
// field is `is_enabled`, not `enabled`.

export function useAgentDefinitions() {
  return useQuery({
    queryKey: ['agent-definitions'],
    queryFn: () => api.get('/agents/definitions').then(r => r.data),
    staleTime: Infinity,
  })
}

export function useOrgAgents(orgId: string | undefined) {
  return useQuery({
    queryKey: ['agents', orgId],
    queryFn: () => api.get<OrgAgent[]>('/agents/', { params: { org_id: orgId } }).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useEnableAgent(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ role, enabled }: { role: string; enabled: boolean }) =>
      api.post(`/agents/${role}/enable`, { is_enabled: enabled }, { params: { org_id: orgId } }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agents', orgId] }),
  })
}

export function useUpdateAgentConfig(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ role, config }: { role: string; config: Record<string, unknown> }) =>
      api.patch(`/agents/${role}/config`, config, { params: { org_id: orgId } }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agents', orgId] }),
  })
}
