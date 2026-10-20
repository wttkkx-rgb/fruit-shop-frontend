import { post } from './request'

export function confirmAiAction(actionId) {
  return post(`/merchant/ai-actions/${actionId}/confirm`, {})
}

export function cancelAiAction(actionId) {
  return post(`/merchant/ai-actions/${actionId}/cancel`, {})
}
