import { useEffect, useState } from "react";

export function useBiometrics() {
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    async function checkSupport() {
      // Placeholder for a real biometric check implementation.
      setIsSupported(false);
    }

    checkSupport();
  }, []);

  return { isSupported };
}
