// Module universel de Retour Haptique Chantier (Web Vibration API)

export function hapticClick() {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(12); // Micro-clic mécanique (12ms)
    } catch {}
  }
}

export function hapticSuccess() {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([40, 50, 80]); // Double impulsion de validation légale
    } catch {}
  }
}

export function hapticWarning() {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([80, 60, 80]); // Alerte rouge (Marge < 20% ou suppression)
    } catch {}
  }
}

export function hapticHeavy() {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(28); // Clic franc de déclencheur
    } catch {}
  }
}