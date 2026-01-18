import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kaziki',
    short_name: 'Kaziki',
    description: 'Kaziki gives hospitality teams and facilities managers a simple way to assign recurring tasks, track who did what, and switch between operational modes.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: 'hsl(222, 47%, 7%)',
    theme_color: 'hsl(222, 47%, 7%)',
    icons: [
      {
        src: '/icon-192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icon-512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/icon-maskable-512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]
  }
}
