import * as Crypto from "expo-crypto";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { PermissionsAndroid, Platform } from "react-native";
import {
  getMessaging,
  getToken,
  deleteToken,
  onMessage,
  onTokenRefresh,
  onNotificationOpenedApp,
  getInitialNotification,
  requestPermission,
  registerDeviceForRemoteMessages,
  AuthorizationStatus,
} from "@react-native-firebase/messaging";
import notifee, { AndroidImportance, EventType } from "@notifee/react-native";
import api from "../api/axios";

const DEVICE_ID_KEY = "apniDiariesPushInstallationId";
const CHANNEL_ID = "default";
const messaging = getMessaging();

export async function getPushInstallationId() {
  let id = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (!id) {
    id = Crypto.randomUUID().replaceAll("-", "");
    await SecureStore.setItemAsync(DEVICE_ID_KEY, id);
  }
  return id;
}

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: "ApniDiaries notifications",
    importance: AndroidImportance.HIGH,
    vibration: true,
  });
}

async function askPermission() {
  if (Platform.OS === "android") {
    if (Platform.Version >= 33) {
      const res = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      return res === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  }
  const status = await requestPermission(messaging);
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
}

let inFlight = null;
let lastRunAt = 0;

export function initPushNotifications() {
  if (inFlight) return inFlight;
  if (Date.now() - lastRunAt < 30000) return Promise.resolve();
  inFlight = registerPush().finally(() => {
    inFlight = null;
    lastRunAt = Date.now();
  });
  return inFlight;
}

async function registerPush() {
  if (!Device.isDevice || !["android", "ios"].includes(Platform.OS)) return;
  try {
    await ensureChannel();
    const granted = await askPermission();
    const deviceId = await getPushInstallationId();
    console.info("[Push] permission granted:", granted);

    if (!granted) {
      await api.post("/api/push/unsubscribe", { deviceId }).catch(() => {});
      return;
    }

    if (Platform.OS === "ios") await registerDeviceForRemoteMessages(messaging);
    const token = await getToken(messaging);

    await api.post("/api/push/subscribe", {
      subscriptionType: "fcm",
      token,
      platform: Platform.OS,
      deviceId,
    });
    console.info("[Push] FCM token registered:", token.slice(0, 20) + "...");
  } catch (err) {
    console.warn("[Push] Registration failed:", err.response?.status, err.response?.data || err.message);
  }
}

export async function removePushSubscription() {
  lastRunAt = 0;
  try {
    const deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (deviceId) await api.post("/api/push/unsubscribe", { deviceId });
    await deleteToken(messaging).catch(() => {});
  } catch (err) {
    console.warn("[Push] Unregistration failed:", err.message);
  }
}

export async function confirmPushPairing(code) {
  const deviceId = await getPushInstallationId();
  return api.post("/api/push/pairing/confirm", { code, deviceId });
}

export function addPushTokenRefreshListener() {
  if (!Device.isDevice) return () => {};
  return onTokenRefresh(messaging, () => {
    lastRunAt = 0;
    initPushNotifications().catch(() => {});
  });
}

// Show notifications while the app is open
export function addForegroundDisplayListener() {
  return onMessage(messaging, async (msg) => {
    await ensureChannel();
    await notifee.displayNotification({
      title: msg.notification?.title ?? msg.data?.title,
      body: msg.notification?.body ?? msg.data?.body,
      data: { ...(msg.data || {}), _id: msg.messageId || String(Date.now()) },
      android: { channelId: CHANNEL_ID, pressAction: { id: "default" } },
    });
  });
}

export function addNotificationResponseListener(listener) {
  const unsubFcm = onNotificationOpenedApp(messaging, (msg) => {
    listener(msg.data || {}, msg.messageId);
  });
  const unsubNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS && detail.notification) {
      const data = detail.notification.data || {};
      listener(data, String(data._id || detail.notification.id));
    }
  });
  return () => {
    unsubFcm();
    unsubNotifee();
  };
}

export async function getLastNotificationResponse() {
  const msg = await getInitialNotification(messaging);
  if (!msg) return null;
  return { data: msg.data || {}, identifier: msg.messageId };
}