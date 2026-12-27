import type { MetadataRoute } from 'next';

/** Lets phones add the app to the home screen and open it without the browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Daily health log', short_name: 'Health log', start_url: '/home', display: 'standalone',
    background_color: '#f2f5f0', theme_color: '#0b6e5c',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
