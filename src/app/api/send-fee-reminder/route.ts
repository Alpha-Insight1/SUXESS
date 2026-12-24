import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function toTermiiPhone(raw: string): string | null {
  let d = String(raw || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("234") && d.length >= 13) return d.slice(0, 13);
  if (d.startsWith("0") && d.length === 11) return "234" + d.slice(1);
  if (d.length === 10) return "234" + d;
  if (d.startsWith("234") && d.length === 13) return d;
  return d.length >= 10 ? d : null;
}

/** Format amount like Termii sample: N35000 */
function formatNAmount(n: number): string {
  const whole = Math.round(Number(n) || 0);
  return `N${whole}`;
}

/**
 * Sends the approved Termii "school fees balance" template
 * with real student name + outstanding balance.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (process.env.SMS_ENABLED !== "true") {
      return NextResponse.json(
        {
          error:
            "SMS is not enabled. Set SMS_ENABLED=true on Vercel after Termii is ready.",
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const phone = toTermiiPhone(body.phone);
    const studentName = String(body.studentName || "").trim();
    const balance = Number(body.balance || 0);

    if (!phone) {
      return NextResponse.json(
        { error: "Valid parent phone is required" },
        { status: 400 }
      );
    }
    if (!studentName) {
      return NextResponse.json(
        { error: "Student name is required" },
        { status: 400 }
      );
    }
    if (!(balance > 0)) {
      return NextResponse.json(
        { error: "Balance must be greater than zero" },
        { status: 400 }
      );
    }

    // Exact approved Termii template (Sample 8 style)
    const message = `Dear Parent, this is a reminder that School Fees for ${studentName} has a balance of ${formatNAmount(balance)}. Kindly complete payment. – Suxess Schools`;

    const apiKey = process.env.TERMII_API_KEY;
    const senderId = process.env.TERMII_SENDER_ID || "OE Alert";
    const channel = process.env.TERMII_CHANNEL || "dnd";

    if (!apiKey) {
      return NextResponse.json(
        { error: "TERMII_API_KEY is not configured on the server." },
        { status: 503 }
      );
    }

    const res = await fetch("https://api.ng.termii.com/api/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: phone,
        from: senderId,
        sms: message,
        type: "plain",
        channel,
        api_key: apiKey,
      }),
    });

    const data = await res.json().catch(() => ({}));
    const ok =
      res.ok &&
      (data.message_id ||
        data.code === "ok" ||
        String(data.message || "")
          .toLowerCase()
          .includes("success"));

    if (!ok) {
      return NextResponse.json(
        {
          error:
            data.message ||
            data.error ||
            "Termii could not send this SMS. Check balance and sender ID.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message_id: data.message_id || null,
      preview: message,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Unexpected error" },
      { status: 500 }
    );
  }
}
