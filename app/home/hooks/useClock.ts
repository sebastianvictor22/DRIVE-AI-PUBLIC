import { useEffect, useRef, useState } from "react";
import { formatTime } from "../utils";

export function useClock() {
  const [currentTime, setCurrentTime] = useState(formatTime());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setCurrentTime(formatTime()), 30_000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  return { currentTime };
}
