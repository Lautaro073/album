import webpush, { type PushSubscription } from "web-push";
import { getFirebaseDb } from "@/lib/firebase/admin";
import { getOptionalEnv } from "@/lib/env";
import { getNotificationRecipient, type AlbumOwner } from "@/features/notifications/types";

type SendMemoryCreatedNotificationInput = {
  actorName: AlbumOwner;
  memoryId: string;
  memoryTitle: string;
};

type SendReactionNotificationInput = SendMemoryCreatedNotificationInput & {
  emoji: string;
};

type SendAlbumNotificationInput = {
  actorName: AlbumOwner;
  title: string;
  body: string;
  url: string;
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
  return sendAlbumNotification({
    actorName,
    title: "Nueva foto en nuestro album",
    body: `${actorName} agrego "${memoryTitle}"`,
    url: `/album?open=1&memory=${memoryId}`,
  });
}

export async function sendReactionNotification({
  actorName,
  emoji,
  memoryId,
  memoryTitle,
}: SendReactionNotificationInput): Promise<void> {
  return sendAlbumNotification({
    actorName,
    title: `${emoji} Nueva reaccion`,
    body: `${actorName} reacciono a "${memoryTitle}"`,
    url: `/album?open=1&memory=${memoryId}`,
  });
}

async function sendAlbumNotification({ actorName, title, body, url }: SendAlbumNotificationInput): Promise<void> {
  if (!configureWebPush()) {
    return;
  }

  const recipientName = getNotificationRecipient(actorName);
  const snapshot = await getFirebaseDb().collection("pushSubscriptions").where("ownerName", "==", recipientName).get();

  if (snapshot.empty) {
    return;
  }

  const payload = JSON.stringify({
    title,
    body,
    url,
  });

  await Promise.allSettled(
    snapshot.docs.map(async (document) => {
      const subscription = document.data();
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
          await document.ref.delete();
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
