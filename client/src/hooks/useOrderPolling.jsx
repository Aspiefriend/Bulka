import { useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { api } from '../api/client';

export function useOrderPolling(order, onUpdate) {
  const id = order?.id;
  const status = order?.status;
  const paymentStatus = order?.paymentStatus;

  useEffect(() => {
    const needPoll = id && status === 'new' && paymentStatus === 'pending';
    if (!needPoll) return;

    let stopped = false;
    const tick = async () => {
      try {
        const res = await api.post(`/payments/sync/${id}`);
        if (!stopped && res?.data) {
          // Проверяем, изменился ли статус, чтобы не вызывать onUpdate зря
          if (res.data.paymentStatus !== paymentStatus) {
            onUpdate(res.data);
          }
        }
      } catch {}
    };

    const interval = setInterval(tick, 5000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [id, status, paymentStatus]);
}
export default useOrderPolling;
