// Minimal pass-through service worker for PWA installability.
// Does NOT cache authenticated Supabase API calls.
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  // Always let the network handle requests (keeps live CRM/Supabase fresh & secure)
  if (event.request.method !== 'GET') return
})
