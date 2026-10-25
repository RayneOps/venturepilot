import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Document } from '@/types'

// NOTE: the backend documents router (services/api/routers/documents.py) is
// mounted at `/documents` and takes `org_id` as a query parameter — there is
// no `/documents/organizations/{org_id}/documents` route. The list endpoint's
// folder filter query param is `folder`, not `folder_id`.

export function useDocuments(orgId: string | undefined, folder?: string) {
  return useQuery({
    queryKey: ['documents', orgId, folder],
    queryFn: () =>
      api.get<Document[]>('/documents/', {
        params: { org_id: orgId, ...(folder ? { folder } : {}) },
      }).then(r => r.data),
    enabled: !!orgId,
  })
}

export function useUploadDocument(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) =>
      api.post<Document>('/documents/upload', formData, {
        params: { org_id: orgId },
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', orgId] }),
  })
}

export function useDeleteDocument(orgId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (documentId: string) =>
      api.delete(`/documents/${documentId}`, { params: { org_id: orgId } }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', orgId] }),
  })
}
