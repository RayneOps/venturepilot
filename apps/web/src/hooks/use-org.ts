'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'

interface OrgContext {
  orgId: string | null
  userId: string | null
  loading: boolean
}

export function useOrg(): OrgContext {
  const [state, setState] = useState<OrgContext>({ orgId: null, userId: null, loading: true })
  const supabase = createBrowserClient()

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) {
        setState({ orgId: null, userId: null, loading: false })
        return
      }
      // Organization ID is stored in user metadata during onboarding
      const orgId = user.user_metadata?.organization_id as string | undefined
      if (!cancelled) {
        setState({ orgId: orgId ?? null, userId: user.id, loading: false })
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  return state
}
