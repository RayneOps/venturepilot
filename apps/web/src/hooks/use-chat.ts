import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Channel, Message } from '@/types'

export function useChannels(orgId: string | undefined) {
  return useQuery({
    queryKey: ['channels', orgId],
    queryFn: () => api.get<Channel[]>(`/chat/organizations/${orgId}/channels`).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useMessages(orgId: string | undefined, channelId: string | undefined) {
  return useQuery({
    queryKey: ['messages', orgId, channelId],
    queryFn: () =>
      api.get<Message[]>(`/chat/organizations/${orgId}/channels/${channelId}/messages`).then(r => r.data),
    enabled: !!orgId && !!channelId,
    refetchInterval: 5_000,
  })
}

export function useSendMessage(orgId: string, channelId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (content: string) =>
      api.post<Message>(`/chat/organizations/${orgId}/channels/${channelId}/messages`, { content }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['messages', orgId, channelId] }),
  })
}

export function useCreateChannel(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; description?: string; channel_type?: string }) =>
      api.post<Channel>(`/chat/organizations/${orgId}/channels`, data).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['channels', orgId] }),
  })
}
