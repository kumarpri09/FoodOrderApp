import api from "./api";

// Fetch restaurants with search and pagination.
export async function fetchAdminRestaurants({
  page = 1,
  limit = 10,
  search = ""
} = {}) {
  const response = await api.get("/admin/restaurants", {
    params: { page, limit, search }
  });

  return response.data;
}

// Fetch one restaurant's details.
export async function fetchAdminRestaurantById(restaurantId) {
  const response = await api.get(`/admin/restaurants/${restaurantId}`);
  return response.data;
}

// Create a restaurant.
export async function createAdminRestaurant(restaurantData) {
  const response = await api.post(
    "/admin/restaurants",
    restaurantData
  );

  return response.data;
}

// Update restaurant information.
export async function updateAdminRestaurant(restaurantId, restaurantData) {
  const response = await api.put(
    `/admin/restaurants/${restaurantId}`,
    restaurantData
  );

  return response.data;
}

// Activate or deactivate a restaurant.
export async function updateAdminRestaurantStatus(restaurantId, is_active) {
  const response = await api.patch(
    `/admin/restaurants/${restaurantId}/status`,
    { is_active }
  );

  return response.data;
}
