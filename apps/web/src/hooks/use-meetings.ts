import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Meeting } from '@/types'

export function useMeetings(orgId: string | undefined) {
  return useQuery({
    queryKey: ['meetings', orgId],
    queryFn: () => api.get<Meeting[]>(`/meetings/organizations/${orgId}/meetings`).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useCreateMeeting(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { title: string; scheduled_at: string; description?: string; meeting_type?: string; agenda?: string[] }) =>
      api.post<Meeting>(`/meetings/organizations/${orgId}/meetings`, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meetings', orgId] }),
  })
}

export function useMeetingActionItems(orgId: string | undefined, meetingId: string | undefined) {
  return useQuery({
    queryKey: ['meeting-action-items', orgId, meetingId],
    queryFn: () =>
      api.get(`/meetings/organizations/${orgId}/meetings/${meetingId}/action-items`).then(r => r.data),
    enabled: !!orgId && !!meetingId,
  })
}
