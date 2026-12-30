import api from './api';

export const negotiationService = {
  sendCounterOffer: (enquiryId, counterPricePerUnit, note = '') =>
    api.post(`/api/enquiries/${enquiryId}/counter`, { counterPricePerUnit, note }),
  customerRespond: (enquiryId, action, note = '') =>
    api.patch(`/api/enquiries/${enquiryId}/customer-respond`, { action, note }),
  getHistory: (enquiryId) => api.get(`/api/enquiries/${enquiryId}/history`),
  getNotifications: () => api.get('/api/notifications'),
  markRead: (notificationId) => api.patch(`/api/notifications/${notificationId}/read`),
};
