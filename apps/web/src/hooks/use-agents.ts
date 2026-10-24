import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Agent } from '@/types'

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
    queryFn: () => api.get<Agent[]>(`/agents/organizations/${orgId}/agents`).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useEnableAgent(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ role, enabled }: { role: string; enabled: boolean }) =>
      api.post(`/agents/organizations/${orgId}/agents/${role}/enable`, { enabled }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agents', orgId] }),
  })
}

export function useUpdateAgentConfig(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ role, config }: { role: string; config: Record<string, unknown> }) =>
      api.patch(`/agents/organizations/${orgId}/agents/${role}/config`, config).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agents', orgId] }),
  })
}
