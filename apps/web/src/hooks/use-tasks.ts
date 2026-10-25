import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Task } from '@/types'

// NOTE: the backend tasks router (services/api/routers/tasks.py) is mounted at
// `/tasks` and takes `org_id` as a query parameter, not a path segment — there
// is no `/tasks/organizations/{org_id}/tasks` route.

export function useTasks(orgId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', orgId],
    queryFn: () => api.get<Task[]>('/tasks/', { params: { org_id: orgId } }).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useTask(orgId: string | undefined, taskId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', orgId, taskId],
    queryFn: () => api.get<Task>(`/tasks/${taskId}`, { params: { org_id: orgId } }).then(r => r.data),
    enabled: !!orgId && !!taskId,
  })
}

export function useCreateTask(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      title: string
      description?: string
      priority?: string
      assigned_agent_id?: string
      due_date?: string
      instructions?: string
      expected_output?: string
      budget_usd?: number
    }) =>
      api.post<Task>('/tasks/', data, { params: { org_id: orgId } }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', orgId] }),
  })
}

export function useCancelTask(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string) =>
      api.delete(`/tasks/${taskId}`, { params: { org_id: orgId } }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', orgId] }),
  })
}

export function useTaskRuns(orgId: string | undefined, taskId: string | undefined) {
  return useQuery({
    queryKey: ['task-runs', orgId, taskId],
    queryFn: () =>
      api.get(`/tasks/${taskId}/runs`, { params: { org_id: orgId } }).then(r => r.data),
    enabled: !!orgId && !!taskId,
  })
}
