import api from "./api";

export async function fetchAllAdminOrders() {
  const response = await api.get("/admin/orders");
  return response.data;
}

export async function updateAdminOrderStatus(orderId, status) {
  const response = await api.patch(
    `/admin/orders/${orderId}/status`,
    { status }
  );

  return response.data;
}
