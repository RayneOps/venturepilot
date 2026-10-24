import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Task, TaskStatus } from '@/types'

export function useTasks(orgId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', orgId],
    queryFn: () => api.get<Task[]>(`/tasks/organizations/${orgId}/tasks`).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useTask(orgId: string | undefined, taskId: string | undefined) {
  return useQuery({
    queryKey: ['tasks', orgId, taskId],
    queryFn: () => api.get<Task>(`/tasks/organizations/${orgId}/tasks/${taskId}`).then(r => r.data),
    enabled: !!orgId && !!taskId,
  })
}

export function useCreateTask(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { title: string; description?: string; agent_role?: string; priority?: string }) =>
      api.post<Task>(`/tasks/organizations/${orgId}/tasks`, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', orgId] }),
  })
}

export function useCancelTask(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string) =>
      api.patch(`/tasks/organizations/${orgId}/tasks/${taskId}`, { status: 'cancelled' }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', orgId] }),
  })
}

export function useTaskRuns(orgId: string | undefined, taskId: string | undefined) {
  return useQuery({
    queryKey: ['task-runs', orgId, taskId],
    queryFn: () =>
      api.get(`/tasks/organizations/${orgId}/tasks/${taskId}/runs`).then(r => r.data),
    enabled: !!orgId && !!taskId,
  })
}
