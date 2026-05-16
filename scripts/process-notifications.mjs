import { deliverQueuedNotifications, queueNotificationsForPendingEvents } from "../src/notifications/service.mjs";

const queueResult = await queueNotificationsForPendingEvents();
const deliveryResult = await deliverQueuedNotifications();

console.log(JSON.stringify({
  queueResult,
  deliveryResult
}, null, 2));
