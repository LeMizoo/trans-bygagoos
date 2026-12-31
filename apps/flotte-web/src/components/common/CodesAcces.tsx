import { Copy, X } from 'lucide-react';
import { useState } from 'react';
import { APPLICATION_MOBILE } from '../../config/applications';

export interface Codes { nom: string; codeAcces: string; pin: string }

/** Affiche une seule fois le code et le PIN d'un membre, avec un message prêt à lui transmettre. */
export function CodesAcces({ codes, onClose }: { codes: Codes; onClose: () => void }) {
  const [copie, setCopie] = useState(false);
  const copier = () => navigator.clipboard
    .writeText(`Application : ${APPLICATION_MOBILE}\nCode : ${codes.codeAcces}\nPIN : ${codes.pin}`)
    .then(() => setCopie(true))
    .catch(() => setCopie(false));

  return (
    <div role="alert" className="mb-6 p-4 rounded-xl border-2 border-orange-300 bg-orange-50 dark:bg-orange-900/20">
      <div className="flex justify-between gap-4">
        <p className="font-bold">Accès mobile de {codes.nom}</p>
        <button aria-label="Fermer" onClick={onClose}><X size={18} /></button>
      </div>
      <p className="font-mono text-lg my-2">Code : {codes.codeAcces} &nbsp; PIN : {codes.pin}</p>
      <p className="text-sm text-gray-500 mb-3">Transmettez ces informations maintenant : le PIN ne sera plus affiché.</p>
      <button onClick={copier} className="flex items-center gap-2 px-3 py-1.5 bg-orange-600 text-white rounded-lg text-sm hover:bg-orange-700">
        <Copy size={14} /> {copie ? 'Copié' : 'Copier pour envoyer'}
      </button>
    </div>
  );
}
