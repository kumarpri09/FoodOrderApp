import api from "./api";

export async function createOrder(orderData) {
  const response = await api.post("/orders", orderData);
  return response.data;
}

export async function fetchMyOrders() {
  const response = await api.get("/orders/my-orders");
  return response.data;
}

export async function fetchOrderById(orderId) {
  const response = await api.get(`/orders/${orderId}`);
  return response.data;
}
