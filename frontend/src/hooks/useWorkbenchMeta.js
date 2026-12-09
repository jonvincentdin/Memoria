/**
 * ============================================================================
 * FILE: src/hooks/useWorkbenchMeta.js
 * PURPOSE:
 *   Manages favorites (`isFavorite`), per-resource tags (`tags`), and custom
 *   tag definitions persisted in Spring's `/api/workbench/resourceMeta` and
 *   `/api/workbench/tag` stores.
 * ============================================================================
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createWorkbench,
  deleteWorkbench,
  listWorkbench,
  updateWorkbench,
} from '@/api/workbench.api'

function normalizeType(type) {
  return String(type || '').toUpperCase()
}

/**
 * Loads and mutates favorites and tags across Notes, Reviewers, and Quizzes.
 */
export function useWorkbenchMeta() {
  const [metaRows, setMetaRows] = useState([])
  const [tagRows, setTagRows] = useState([])
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async (signal) => {
    setLoading(true)
    try {
      const [metas, tags] = await Promise.all([
        listWorkbench('resourceMeta', signal).catch(() => []),
        listWorkbench('tag', signal).catch(() => []),
      ])
      if (signal?.aborted) return
      setMetaRows(Array.isArray(metas) ? metas : [])
      setTagRows(Array.isArray(tags) ? tags : [])
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void reload(controller.signal)
    return () => controller.abort()
  }, [reload])

  const metaMap = useMemo(() => {
    const map = new Map()
    for (const row of metaRows) {
      const key = `${normalizeType(row.resourceType)}:${row.resourceId}`
      map.set(key, row)
    }
    return map
  }, [metaRows])

  const isFavorite = useCallback(
    (resourceType, resourceId) => {
      const row = metaMap.get(`${normalizeType(resourceType)}:${resourceId}`)
      return Boolean(row?.isFavorite)
    },
    [metaMap],
  )

  const getTags = useCallback(
    (resourceType, resourceId) => {
      const row = metaMap.get(`${normalizeType(resourceType)}:${resourceId}`)
      return Array.isArray(row?.tags) ? row.tags : []
    },
    [metaMap],
  )

  const upsertMeta = useCallback(
    async (resourceType, resourceId, patch) => {
      const type = normalizeType(resourceType)
      const existing = metaMap.get(`${type}:${resourceId}`)

      if (existing) {
        const nextPayload = {
          resourceType: type,
          resourceId,
          isFavorite: Boolean(existing.isFavorite),
          tags: Array.isArray(existing.tags) ? existing.tags : [],
          ...patch,
        }
        const saved = await updateWorkbench('resourceMeta', existing.id, nextPayload)
        setMetaRows((prev) => prev.map((r) => (r.id === existing.id ? saved : r)))
        return saved
      }

      const nextPayload = {
        resourceType: type,
        resourceId,
        isFavorite: false,
        tags: [],
        ...patch,
      }
      const created = await createWorkbench('resourceMeta', nextPayload)
      setMetaRows((prev) => [created, ...prev])
      return created
    },
    [metaMap],
  )

  const toggleFavorite = useCallback(
    async (resourceType, resourceId) => {
      const current = isFavorite(resourceType, resourceId)
      return upsertMeta(resourceType, resourceId, { isFavorite: !current })
    },
    [isFavorite, upsertMeta],
  )

  const setResourceTags = useCallback(
    async (resourceType, resourceId, nextTags) => {
      const clean = [...new Set(nextTags.map((t) => String(t).trim()).filter(Boolean))]
      return upsertMeta(resourceType, resourceId, { tags: clean })
    },
    [upsertMeta],
  )

  const createTag = useCallback(
    async (name) => {
      const cleanName = String(name || '').trim()
      if (!cleanName) return null
      const exists = tagRows.find(
        (t) => String(t.name || '').toLowerCase() === cleanName.toLowerCase(),
      )
      if (exists) return exists
      const created = await createWorkbench('tag', { name: cleanName })
      setTagRows((prev) => [created, ...prev])
      return created
    },
    [tagRows],
  )

  const deleteTag = useCallback(async (id) => {
    await deleteWorkbench('tag', id)
    setTagRows((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Merge explicitly created tags + any tags used on resources
  const allTagNames = useMemo(() => {
    const names = new Set()
    for (const row of tagRows) {
      if (row.name) names.add(row.name)
    }
    for (const row of metaRows) {
      if (Array.isArray(row.tags)) {
        for (const tag of row.tags) {
          if (tag) names.add(tag)
        }
      }
    }
    return [...names].sort((a, b) => a.localeCompare(b))
  }, [tagRows, metaRows])

  return {
    loading,
    metaRows,
    tagRows,
    allTagNames,
    isFavorite,
    toggleFavorite,
    getTags,
    setResourceTags,
    createTag,
    deleteTag,
    reload,
  }
}
