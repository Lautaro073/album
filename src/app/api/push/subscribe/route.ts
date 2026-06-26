import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getFirebaseDb } from "@/lib/firebase/admin";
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

  try {
    const id = createHash("sha256").update(endpoint).digest("hex");
    await getFirebaseDb().collection("pushSubscriptions").doc(id).set(
      {
        ownerName: body.ownerName,
        endpoint,
        p256dh,
        auth,
        userAgent: request.headers.get("user-agent") ?? "",
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No pudimos guardar la suscripcion." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
