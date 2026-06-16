import webpush, { type PushSubscription } from "web-push";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { getOptionalEnv } from "@/lib/env";
import { getNotificationRecipient, type AlbumOwner } from "@/features/notifications/types";

type SendMemoryCreatedNotificationInput = {
  actorName: AlbumOwner;
  memoryId: string;
  memoryTitle: string;
};

let configured = false;

function configureWebPush(): boolean {
  const publicKey = getOptionalEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY");
  const privateKey = getOptionalEnv("VAPID_PRIVATE_KEY");

  if (!publicKey || !privateKey) {
    return false;
  }

  if (!configured) {
    webpush.setVapidDetails(getOptionalEnv("VAPID_SUBJECT", "mailto:album@example.com"), publicKey, privateKey);
    configured = true;
  }

  return true;
}

export async function sendMemoryCreatedNotification({
  actorName,
  memoryId,
  memoryTitle,
}: SendMemoryCreatedNotificationInput): Promise<void> {
  if (!configureWebPush()) {
    return;
  }

  const recipientName = getNotificationRecipient(actorName);
  const supabase = createSupabaseServiceClient();
  const { data: subscriptions, error } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("owner_name", recipientName);

  if (error || !subscriptions?.length) {
    return;
  }

  const payload = JSON.stringify({
    title: "Nueva foto en nuestro album",
    body: `${actorName} agrego "${memoryTitle}"`,
    url: `/album?open=1&memory=${memoryId}`,
  });

  await Promise.allSettled(
    subscriptions.map(async (subscription) => {
      const pushSubscription: PushSubscription = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      };

      try {
        await webpush.sendNotification(pushSubscription, payload);
      } catch (error) {
        if (isGonePushSubscription(error)) {
          await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
        }
      }
    }),
  );
}

function isGonePushSubscription(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    (error.statusCode === 404 || error.statusCode === 410)
  );
}
