"use client";
import { useEffect, useState } from "react";

export function PaymentToggle() {
  const [fail, setFail] = useState(false);

  useEffect(() => {
    fetch("/api/demo/toggle-payment")
      .then((r) => r.json())
      .then((j) => setFail(!!j.fail))
      .catch(() => {});
  }, []);

  async function flip() {
    const next = !fail;
    await fetch("/api/demo/toggle-payment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fail: next }),
    });
    setFail(next);
  }

  return (
    <button
      onClick={flip}
      className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
        fail ? "bg-red-600 text-white" : "bg-neutral-200 text-neutral-700"
      }`}
    >
      Force payment fail: {fail ? "ON" : "off"}
    </button>
  );
}
