import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Document } from '@/types'

export function useDocuments(orgId: string | undefined, folderId?: string) {
  return useQuery({
    queryKey: ['documents', orgId, folderId],
    queryFn: () =>
      api.get<Document[]>(`/documents/organizations/${orgId}/documents`, {
        params: folderId ? { folder_id: folderId } : undefined,
      }).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useUploadDocument(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) =>
      api.post<Document>(`/documents/organizations/${orgId}/documents/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', orgId] }),
  })
}

export function useDeleteDocument(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (documentId: string) =>
      api.delete(`/documents/organizations/${orgId}/documents/${documentId}`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', orgId] }),
  })
}
