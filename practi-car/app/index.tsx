'use client'
import { useEffect } from 'react'
import { router } from 'expo-router'
import { useAuth } from '@/lib/authStore'
import { seedIfEmpty } from '@/lib/seed'

export default function Index() {
  const { user, loading, hydrate } = useAuth()

  useEffect(() => {
    (async () => {
      await seedIfEmpty()
      await hydrate()
    })()
  }, [hydrate])

  useEffect(() => {
    if (loading) return
    if (!user) return router.replace('/login')
    if (!user.selectedLicenseId) return router.replace('/licencia')
    router.replace('/(tabs)') // entra a tabs, cuyo Home es (tabs)/index.tsx
  }, [loading, user])

  return null
}
