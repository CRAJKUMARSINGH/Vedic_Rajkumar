// SPDX-License-Identifier: MIT
/**
 * Web Push subscription management.
 *
 * Uses the browser PushManager API to subscribe/unsubscribe and mirrors the
 * subscription state to the `push_subscriptions` Supabase table.
 *
 * Returns null gracefully when:
 *   - Push API is unsupported in the current browser
 *   - VITE_VAPID_PUBLIC_KEY is not set
 *   - Service worker registration is unavailable
 */

import { supabase } from '../integrations/supabase/client';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Convert a URL-safe base64 string to a Uint8Array.
 * Required to pass the VAPID public key to PushManager.subscribe().
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64  = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const rawData    = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Returns true when the browser supports the Service Worker + Push APIs.
 */
function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

/**
 * Subscribe the current user to Web Push notifications.
 *
 * Stores the subscription in the `push_subscriptions` table (upsert by
 * endpoint so re-subscribing from the same browser does not duplicate rows).
 *
 * @returns The PushSubscription on success, or null if unsupported / not
 *          configured / permission denied.
 */
export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;

  const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  if (!vapidKey) {
    console.warn('[push] VITE_VAPID_PUBLIC_KEY is not set — push disabled.');
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const applicationServerKey = urlBase64ToUint8Array(vapidKey);

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly:      true,
      applicationServerKey,
    });

    const { keys } = subscription.toJSON();
    if (!keys?.auth || !keys.p256dh) return null;

    // Persist to Supabase (upsert on endpoint)
    const { error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          endpoint: subscription.endpoint,
          auth:     keys.auth,
          p256dh:   keys.p256dh,
        },
        { onConflict: 'endpoint' },
      );

    if (error) {
      console.error('[push] Failed to persist subscription.');
      return null;
    }

    return subscription;
  } catch (err) {
    // Permission denied or any other failure
    console.error('[push] subscribeToPush failed:', err);
    return null;
  }
}

/**
 * Unsubscribe the current browser from Web Push notifications.
 *
 * Deletes the matching row from `push_subscriptions` and calls
 * PushSubscription.unsubscribe() on the browser side.
 */
export async function unsubscribeFromPush(): Promise<void> {
  if (!isPushSupported()) return;

  try {
    const registration   = await navigator.serviceWorker.ready;
    const subscription   = await registration.pushManager.getSubscription();
    if (!subscription) return;

    const endpoint = subscription.endpoint;

    // Remove from Supabase first so the edge function does not fire between
    // the browser unsubscribe and the DB delete.
    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint);

    if (error) {
      console.error('[push] Failed to delete subscription from DB.');
    }

    await subscription.unsubscribe();
  } catch (err) {
    console.error('[push] unsubscribeFromPush failed:', err);
  }
}
