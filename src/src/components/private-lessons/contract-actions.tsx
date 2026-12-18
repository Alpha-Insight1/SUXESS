"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Link2, Loader2 } from "lucide-react";

type Contract = {
  id: string;
  teacher_name: string;
  teacher_amount: number;
  teacher_phone?: string | null;
  contract_token: string;
  status: string;
  signed_at?: string | null;
  signed_name?: string | null;
};

export function ContractActions({ contracts }: { contracts: Contract[] }) {
  if (!contracts || contracts.length === 0) return null;

  return (
    <div className="mt-1 space-y-1.5">
      {contracts.map((c) => (
        <ContractRow key={c.id} contract={c} />
      ))}
    </div>
  );
}

function ContractRow({ contract }: { contract: Contract }) {
  const [copied, setCopied] = useState(false);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/contract/${contract.contract_token}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link:", link);
    }
  };

  const whatsapp = () => {
    const phone = (contract.teacher_phone || "").replace(/\D/g, "");
    let num = phone;
    if (num.startsWith("0")) num = "234" + num.slice(1);
    if (num.length === 10) num = "234" + num;
    const text = encodeURIComponent(
      `Hello ${contract.teacher_name},\n\nPlease review and sign your private lesson teaching agreement from Suxess High School:\n\n${link}\n\nThank you.`
    );
    const url = num
      ? `https://wa.me/${num}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, "_blank");
  };

  const statusStyle: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-green-50 text-green-700 border-green-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    expired: "bg-gray-50 text-gray-600 border-gray-200",
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-medium text-gray-700 truncate max-w-[120px]">
        {contract.teacher_name}
      </span>
      <span
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border ${
          statusStyle[contract.status] || statusStyle.pending
        }`}
      >
        {contract.status === "approved" && <Check className="w-3 h-3" />}
        {contract.status === "approved"
          ? "Signed"
          : contract.status === "pending"
            ? "Pending"
            : contract.status}
      </span>

      {contract.status === "pending" && (
        <>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-gray-200 hover:bg-gray-50 text-gray-600"
            title="Copy approval link"
          >
            {copied ? (
              <Check className="w-3 h-3 text-green-600" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            {copied ? "Copied" : "Link"}
          </button>
          <button
            type="button"
            onClick={whatsapp}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-green-200 bg-green-50 hover:bg-green-100 text-green-700"
            title="Send via WhatsApp"
          >
            <MessageCircle className="w-3 h-3" />
            WhatsApp
          </button>
        </>
      )}

      {contract.status === "approved" && (
        <a
          href={`/contract/${contract.contract_token}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-gray-200 hover:bg-gray-50 text-gray-600"
        >
          <Link2 className="w-3 h-3" />
          View
        </a>
      )}
    </div>
  );
}

/** Button used right after creating a lesson to send the first contract */
export function SendContractButton({
  token,
  teacherName,
  teacherPhone,
}: {
  token: string;
  teacherName: string;
  teacherPhone?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const getLink = () =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/contract/${token}`;

  const copy = async () => {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(getLink());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link:", getLink());
    }
    setBusy(false);
  };

  const whatsapp = () => {
    const phone = (teacherPhone || "").replace(/\D/g, "");
    let num = phone;
    if (num.startsWith("0")) num = "234" + num.slice(1);
    if (num.length === 10) num = "234" + num;
    const text = encodeURIComponent(
      `Hello ${teacherName},\n\nPlease review and sign your private lesson teaching agreement from Suxess High School:\n\n${getLink()}\n\nThank you.`
    );
    window.open(
      num ? `https://wa.me/${num}?text=${text}` : `https://wa.me/?text=${text}`,
      "_blank"
    );
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={copy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-50"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? "Link copied" : "Copy link"}
      </button>
      <button
        type="button"
        onClick={whatsapp}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-700 text-white hover:bg-green-800"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        WhatsApp teacher
      </button>
    </div>
  );
}
