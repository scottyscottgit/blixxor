'use client';

import { useEffect } from 'react';

export default function RegisterServiceWorker() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('Blixxor PWA Service Worker actif avec le périmètre :', registration.scope);
        })
        .catch((error) => {
          console.error('Erreur enregistrement Service Worker :', error);
        });
    }
  }, []);

  return null;
}