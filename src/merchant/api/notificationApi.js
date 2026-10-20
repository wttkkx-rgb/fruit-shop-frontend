import { get, patch } from './request'

export async function getNotificationList(limit = 20) {
  const data = await get('/merchant/notifications', {
    limit,
  })

  return (
    data || {
      unreadCount: 0,
      items: [],
    }
  )
}

export async function markNotificationRead(
  notificationId,
) {
  const data = await patch(
    `/merchant/notifications/${notificationId}/read`,
  )

  return data || null
}

export async function markAllNotificationsRead() {
  const data = await patch(
    '/merchant/notifications/read-all',
  )

  return data || { unreadCount: 0 }
}
