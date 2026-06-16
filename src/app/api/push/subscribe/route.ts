import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { isAlbumOwner } from "@/features/notifications/types";

type SubscribeRequest = {
  ownerName?: unknown;
  subscription?: {
    endpoint?: unknown;
    keys?: {
      p256dh?: unknown;
      auth?: unknown;
    };
  };
};

export async function POST(request: Request) {
  const body = (await request.json()) as SubscribeRequest;

  if (!isAlbumOwner(body.ownerName)) {
    return NextResponse.json({ error: "Elige si este celular es de Lautaro o Luana." }, { status: 400 });
  }

  const endpoint = body.subscription?.endpoint;
  const p256dh = body.subscription?.keys?.p256dh;
  const auth = body.subscription?.keys?.auth;

  if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") {
    return NextResponse.json({ error: "La suscripcion push no es valida." }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      owner_name: body.ownerName,
      endpoint,
      p256dh,
      auth,
      user_agent: request.headers.get("user-agent") ?? "",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" },
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
