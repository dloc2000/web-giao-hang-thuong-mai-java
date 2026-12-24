/* Firebase Cloud Messaging Service Worker (Web Push background notifications) */
self.addEventListener("push", function (event) {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: "GiaoHang.vn", body: event.data.text() } };
  }

  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || data.title || "Thông báo mới từ GiaoHang.vn";
  const options = {
    body: notification.body || data.body || "",
    data: { linkUrl: data.linkUrl || "/orders" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.linkUrl) || "/orders";
  event.waitUntil(clients.openWindow(targetUrl));
});
