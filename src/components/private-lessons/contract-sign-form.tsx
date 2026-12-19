"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ContractSignForm({
  token,
  teacherName,
}: {
  token: string;
  teacherName: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [name, setName] = useState(teacherName || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#14532d";
      ctx.lineWidth = 2.2;
    }
  }, []);

  const getPos = (e: React.TouchEvent | React.MouseEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      const t = e.touches[0];
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return {
      x: (e as React.MouseEvent).clientX - rect.left,
      y: (e as React.MouseEvent).clientY - rect.top,
    };
  };

  const start = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  };

  const move = (e: React.TouchEvent | React.MouseEvent) => {
    if (!drawing) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasStroke(true);
  };

  const end = () => setDrawing(false);

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasStroke(false);
    }
  };

  const approve = async () => {
    setError("");
    if (!name.trim()) {
      setError("Please type your full name.");
      return;
    }
    if (!hasStroke) {
      setError("Please draw your signature above.");
      return;
    }
    setLoading(true);
    const signatureData = canvasRef.current?.toDataURL("image/png") || null;

    const { data, error: upErr } = await supabase
      .from("private_lesson_contracts")
      .update({
        status: "approved",
        signed_at: new Date().toISOString(),
        signed_name: name.trim(),
        signature_data: signatureData,
        used_at: new Date().toISOString(),
        user_agent:
          typeof navigator !== "undefined" ? navigator.userAgent : null,
      })
      .eq("contract_token", token)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    setLoading(false);

    if (upErr) {
      setError(upErr.message || "Could not save signature. Try again.");
      return;
    }
    if (!data) {
      setError(
        "This link was already used or is no longer valid. Contact the school office."
      );
      return;
    }

    setDone(true);
    // Refresh so the page switches to the one-time closed state
    setTimeout(() => router.refresh(), 1200);
  };

  if (done) {
    return (
      <div className="mt-6 border-t border-gray-200 pt-6 text-center">
        <p className="text-lg font-semibold text-green-800">
          Signature saved successfully
        </p>
        <p className="text-sm text-gray-500 mt-1">
          This link is now closed and cannot be used again.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 border-t border-gray-200 pt-6 print:hidden">
      <h2 className="font-semibold text-green-800 mb-1">Sign this agreement</h2>
      <p className="text-xs text-gray-500 mb-4">
        Draw your signature with your finger or mouse, then confirm your name.
        This link works only once.
      </p>

      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Draw signature
        </label>
        <div className="relative border-2 border-dashed border-green-200 rounded-xl bg-white overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-36 touch-none cursor-crosshair"
            style={{ touchAction: "none" }}
            onMouseDown={start}
            onMouseMove={move}
            onMouseUp={end}
            onMouseLeave={end}
            onTouchStart={start}
            onTouchMove={move}
            onTouchEnd={end}
          />
          {!hasStroke && (
            <p className="absolute inset-0 flex items-center justify-center text-gray-300 text-sm pointer-events-none">
              Sign here
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={clear}
          className="mt-1.5 text-xs text-gray-500 underline"
        >
          Clear signature
        </button>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Full name (as signature confirmation)
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Type your full name"
          className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600"
        />
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={approve}
        className="w-full sm:w-auto px-8 py-3 bg-green-800 hover:bg-green-900 text-white font-semibold rounded-xl text-sm disabled:opacity-60 transition-colors"
      >
        {loading ? "Submitting…" : "I agree — Approve contract"}
      </button>
      <p className="mt-2 text-[11px] text-gray-400">
        By tapping Approve you confirm you have read and accept the terms
        above. After approval this link cannot be opened again.
      </p>
    </div>
  );
}
