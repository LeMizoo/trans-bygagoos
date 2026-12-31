import { useCallback, useEffect, useState } from 'react';

export interface Message { ok: boolean; texte: string }

/** Message temporaire affiché en haut de l'écran. */
export function useAlerte() {
  const [msg, setMsg] = useState<Message | null>(null);
  useEffect(() => {
    if (!msg) return;
    const minuteur = setTimeout(() => setMsg(null), msg.ok ? 3000 : 6000);
    return () => clearTimeout(minuteur);
  }, [msg]);
  const afficher = useCallback((ok: boolean, texte: string) => setMsg({ ok, texte }), []);
  const alerte = msg && <div role="status" className={`floating-alert ${msg.ok ? 'success' : 'warning'}`}>{msg.texte}</div>;
  return { alerte, afficher };
}
