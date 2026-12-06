// hooks/useStartupPermissions.ts
import { useEffect } from 'react';

async function ensureMicrophonePermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    // Demande la permission puis coupe immédiatement la piste.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
  } catch {
    // refusée ou indisponible : les services émettront leur propre erreur à l'usage
  }
}

async function ensureCameraPermission(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stream.getTracks().forEach((t) => t.stop());
  } catch {
    // idem
  }
}

export function useStartupPermissions(): void {
  useEffect(() => {
    // Exécution unique au montage de App.tsx
    void (async () => {
      await ensureCameraPermission();
      await ensureMicrophonePermission();
    })();
  }, []);
}