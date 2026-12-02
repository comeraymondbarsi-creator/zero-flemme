/// <reference lib="webworker" />
// Service worker : tout est mis en cache pour marcher 100 % hors ligne,
// et rappels en arrière-plan quand le téléphone le permet (synchro périodique, Chrome Android).

import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { db } from './db/db'
import { dkey } from './logic/dates'
import { reminderText, shouldRemind } from './logic/reminder'
import { normalize } from './logic/state'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null } | string>
}

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// mise à jour seulement quand l'utilisateur clique « Mettre à jour »
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') void self.skipWaiting()
})

async function checkReminder() {
  const row = await db.kv.get('state')
  if (!row?.value) return
  const s = normalize(row.value)
  const now = new Date()
  const last = ((await db.kv.get('meta:lastReminder'))?.value as string | undefined) ?? null
  if (!shouldRemind(s, now, last)) return
  const t = reminderText(s, now)
  await self.registration.showNotification(t.title, {
    body: t.body,
    tag: 'zf-rappel',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
  })
  await db.kv.put({ key: 'meta:lastReminder', value: dkey(now), at: Date.now() })
}

interface PeriodicSyncEvent extends ExtendableEvent {
  tag: string
}

self.addEventListener('periodicsync' as keyof ServiceWorkerGlobalScopeEventMap, (event) => {
  const e = event as PeriodicSyncEvent
  if (e.tag === 'zf-rappel') e.waitUntil(checkReminder())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const c of list) {
        if ('focus' in c) return (c as WindowClient).focus()
      }
      return self.clients.openWindow(self.registration.scope)
    })(),
  )
})
