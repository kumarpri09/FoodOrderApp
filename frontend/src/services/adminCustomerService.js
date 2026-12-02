import api from "./api";

// Fetch customers with optional search and pagination.
export async function fetchAdminCustomers({
  page = 1,
  limit = 10,
  search = ""
} = {}) {
  const response = await api.get("/admin/customers", {
    params: { page, limit, search }
  });

  return response.data;
}

// Fetch an individual customer's profile.
export async function fetchAdminCustomerById(customerId) {
  const response = await api.get(`/admin/customers/${customerId}`);
  return response.data;
}

// Fetch a customer's order history.
export async function fetchAdminCustomerOrders(customerId) {
  const response = await api.get(`/admin/customers/${customerId}/orders`);
  return response.data;
}

// Activate or deactivate a customer account.
export async function updateAdminCustomerStatus(customerId, is_active) {
  const response = await api.patch(
    `/admin/customers/${customerId}/status`,
    { is_active }
  );

  return response.data;
}
