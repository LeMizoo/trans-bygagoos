import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient, { messageErreur } from '../api/client';

export default function ListeNotifications({ max }: { max?: number }) {
  const qc = useQueryClient();
  const { data: notifs = [], error } = useQuery<any[]>({
    queryKey: ['notifications'],
    queryFn: () => apiClient.get('/notifications').then((r) => r.data),
  });
  const toutLire = useMutation({
    mutationFn: () => apiClient.put('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  if (error) return <p role="alert" className="loading">{messageErreur(error)}</p>;
  if (notifs.length === 0) return <p className="loading">Aucune notification pour l'instant.</p>;

  return (
    <div>
      {notifs.slice(0, max).map((n) => (
        <div key={n.id} style={{ background: '#F6F1E9', borderRadius: 10, padding: 10, marginBottom: 8, borderLeft: `3px solid ${n.lu ? '#DAD1C2' : '#BA4A0C'}` }}>
          <div style={{ fontWeight: 'bold', color: '#BA4A0C', fontSize: 13 }}>{n.titre}</div>
          <div style={{ fontSize: 13, color: '#50605A' }}>{n.message}</div>
          <div className="course-date">{new Date(n.createdAt).toLocaleString('fr', { dateStyle: 'medium', timeStyle: 'short' })}</div>
        </div>
      ))}
      {notifs.some((n) => !n.lu) && <button className="back-btn" disabled={toutLire.isPending} onClick={() => toutLire.mutate()}>Tout marquer comme lu</button>}
    </div>
  );
}
