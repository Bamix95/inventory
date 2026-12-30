import { useEffect, useState } from "react";
import { getHealth } from "@/services/health.service";

export function useHealth() {
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    getHealth()
      .then((data) => setMessage(data.message))
      .catch(() => setMessage("Could not reach the API"));
  }, []);

  return message;
}