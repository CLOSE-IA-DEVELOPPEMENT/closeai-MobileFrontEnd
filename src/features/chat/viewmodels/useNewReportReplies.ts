import { useAuth } from '@/features/auth';
import { useEffect, useState } from 'react';
import { listMyReports } from '../services/conversationService';
import { countNewReplies } from '../services/reportSeenStore';

// Nombre de réponses de l'administration pas encore vues, relu à chaque ouverture du menu.
export function useNewReportReplies(): number {
  const userId = useAuth().user?.id;
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    if (!userId) return;
    listMyReports()
      .then((items) => countNewReplies(userId, items))
      .then((value) => {
        if (active) setCount(value);
      })
      .catch(() => undefined); // le menu reste utilisable sans ce badge
    return () => {
      active = false;
    };
  }, [userId]);
  return count;
}
