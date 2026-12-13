import { useCallback, useEffect, useRef, useState } from "react";

export function useToastMessage(durationMs = 2200) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string) => {
      setToastMessage(message);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setToastMessage(null);
      }, durationMs);
    },
    [durationMs],
  );

  return { toastMessage, showToast };
}
