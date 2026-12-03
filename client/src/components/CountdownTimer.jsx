function CountdownTimer({ deadline, now }) {
  const msLeft = Math.max(0, new Date(deadline) - now);

  if (msLeft === 0) {
    return (
      <span className="inline-block px-2.5 py-1 bg-[#fdecea] text-[#c0392b] rounded-md text-[13px] font-semibold">
        Время оплаты истекло
      </span>
    );
  }

  const minutes = Math.floor(msLeft / 60000);
  const seconds = Math.floor((msLeft % 60000) / 1000);

  return (
    <span className="inline-block px-2.5 py-1 bg-[#fef3c7] text-[#92400e] rounded-md text-[13px] font-semibold">
      Оплатить за {minutes}:{seconds.toString().padStart(2, '0')}
    </span>
  );
}
export default CountdownTimer;
