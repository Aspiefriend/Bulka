export const STATUS_LABELS = {
  new: 'Новый',
  accepted: 'Принят',
  cooking: 'Готовится',
  delivering: 'Доставляется',
  done: 'Выполнен',
  cancelled: 'Отменён',
};

export function toJsDate(value) {
  if (!value) return null;
  return typeof value.toDate === 'function' ? value.toDate() : new Date(value);
}

export function formatDate(dateValue) {
  const date = toJsDate(dateValue);
  if (!date) return '';
  const months = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ];
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}, ${hh}:${mm}`;
}

export function getOrderView(order) {
  const { status, paymentStatus, paymentMethod } = order;
  const isOnline = paymentMethod === 'online';

  if (status === 'cancelled') {
    if (isOnline && paymentStatus === 'refund_pending')
      return {
        badge: 'Отменён',
        note: 'Возврат денег в процессе — обычно до 1–3 дней',
        tone: 'info',
      };
    if (isOnline && paymentStatus === 'refunded')
      return {
        badge: 'Отменён',
        note: 'Деньги уже возвращены на карту',
        tone: 'success',
      };
    if (isOnline && paymentStatus === 'refund_failed')
      return {
        badge: 'Отменён',
        note: 'С возвратом возникла проблема — мы свяжемся с вами',
        tone: 'error',
      };
    if (isOnline && paymentStatus === 'succeeded')
      return {
        badge: 'Отменён',
        note: 'Возврат денег в процессе',
        tone: 'info',
      };
    return { badge: 'Отменён', note: 'Заказ отменён', tone: 'muted' };
  }

  if (isOnline) {
    if (paymentStatus === 'succeeded')
      return {
        badge: STATUS_LABELS[status],
        note: 'Оплата прошла',
        tone: 'success',
      };

    if (paymentStatus === 'pending' && status === 'new') {
      const deadline = toJsDate(order.paymentDeadline);
      if (deadline && deadline <= new Date())
        return {
          badge: 'Новый',
          note: 'Время оплаты истекло — заказ скоро будет отменён',
          tone: 'warning',
        };
      return { badge: 'Новый', note: 'Ожидаем оплату', tone: 'warning' };
    }
  }

  return { badge: STATUS_LABELS[status], note: null, tone: 'info' };
}

export default { getOrderView, toJsDate };
