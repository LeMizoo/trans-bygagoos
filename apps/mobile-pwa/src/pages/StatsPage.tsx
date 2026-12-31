import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../stores/authStore';
import { RESUME_VIDE, useTableauDeBord } from '../hooks/useTableauDeBord';
import apiClient, { messageErreur } from '../api/client';
import ResumeActivite from '../components/ResumeActivite';

export default function StatsPage() {
  const { estLivreur } = useAuth();
  const { data: dash, isLoading, error } = useTableauDeBord();
  const { data: depenses = [] } = useQuery<any[]>({
    queryKey: ['depenses'],
    queryFn: () => apiClient.get('/depenses').then((r) => r.data),
  });

  if (isLoading) return <p className="loading">Chargement...</p>;
  if (error) return <p role="alert" className="loading">{messageErreur(error)}</p>;

  const jour = new Date();
  jour.setHours(0, 0, 0, 0);
  const semaine = new Date(jour);
  semaine.setDate(jour.getDate() - ((jour.getDay() + 6) % 7));
  const mois = new Date(jour.getFullYear(), jour.getMonth(), 1);

  const periodes = [
    { titre: "Aujourd'hui", resume: dash?.aujourdhui, depuis: jour },
    { titre: 'Cette semaine', resume: dash?.semaine, depuis: semaine },
    { titre: 'Ce mois-ci', resume: dash?.mois, depuis: mois },
  ];

  return (
    <div>
      {periodes.map(({ titre, resume = RESUME_VIDE, depuis }) => {
        const dep = depenses.filter((d) => new Date(d.date) >= depuis).reduce((s, d) => s + d.montant, 0);
        const reste = resume.gainNet - dep;
        return (
          <div key={titre}>
            <ResumeActivite titre={titre} resume={resume} estLivreur={estLivreur} />
            <div className="course-item" style={{ marginBottom: 18 }}>
              <span style={{ fontSize: 13, color: '#50605A' }}>Après commission et dépenses ({dep.toLocaleString('fr')} Ar)</span>
              <strong style={{ color: reste >= 0 ? '#15803D' : '#B3261E', whiteSpace: 'nowrap' }}>{reste.toLocaleString('fr')} Ar</strong>
            </div>
          </div>
        );
      })}
      <div className="card" style={{ textAlign: 'center', borderColor: '#BA4A0C' }}>
        <div style={{ fontSize: 13, color: '#BA4A0C' }}>Total des versements validés</div>
        <div style={{ fontSize: 28, fontWeight: 600, color: '#BA4A0C' }}>{(dash?.totalVerse ?? 0).toLocaleString('fr')} Ar</div>
      </div>
    </div>
  );
}
