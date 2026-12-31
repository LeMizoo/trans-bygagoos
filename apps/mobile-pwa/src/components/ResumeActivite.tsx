import type { Resume } from '../hooks/useTableauDeBord';

export default function ResumeActivite({ titre, resume, estLivreur }: { titre: string; resume: Resume; estLivreur: boolean }) {
  const cases = [
    { label: estLivreur ? 'Livraisons' : 'Courses', valeur: resume.count.toLocaleString('fr') },
    { label: 'Recettes', valeur: `${resume.prix.toLocaleString('fr')} Ar` },
    { label: 'Commission', valeur: `${resume.commission.toLocaleString('fr')} Ar` },
    { label: 'Après commission', valeur: `${resume.gainNet.toLocaleString('fr')} Ar` },
  ];
  return (
    <div className="card">
      <div className="card-title">{titre}</div>
      <div className="stats-grid">
        {cases.map((c) => (
          <div className="stat-item" key={c.label}><div className="stat-value">{c.valeur}</div><div className="stat-label">{c.label}</div></div>
        ))}
      </div>
    </div>
  );
}
