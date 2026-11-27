import { useState, useEffect } from 'react';
import './CountdownTimer.css';

function CountdownTimer({ deadline }) {
  const calculateTimeLeft = () => {
    const difference = new Date(deadline) - new Date();
    return difference > 0 ? difference : 0;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    if (timeLeft === 0) return;

    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);

      if (newTimeLeft === 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [deadline, timeLeft]);

  if (timeLeft === 0) {
    return (
      <span className="inline-block px-2.5 py-1 bg-[#fdecea] text-[#c0392b] rounded-md text-[13px] font-semibold">
        Время оплаты истекло
      </span>
    );
  }

  const minutes = Math.floor(timeLeft / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);

  return (
    <span className="inline-block px-2.5 py-1 bg-[#fef3c7] text-[#92400e] rounded-md text-[13px] font-semibold">
      Оплатить за {minutes}:{seconds.toString().padStart(2, '0')}
    </span>
  );
}

export default CountdownTimer;
