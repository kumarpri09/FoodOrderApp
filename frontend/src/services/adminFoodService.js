import api from "./api";

export async function fetchAdminFoods({
  page = 1,
  limit = 10,
  search = "",
  restaurant_id = "",
  category_id = "",
  is_available = ""
} = {}) {
  const response = await api.get("/admin/foods", {
    params: {
      page,
      limit,
      search,
      restaurant_id,
      category_id,
      is_available
    }
  });

  return response.data;
}

export async function fetchAdminFoodOptions() {
  const response = await api.get("/admin/foods/options");
  return response.data;
}

export async function createAdminFood(foodData) {
  const response = await api.post("/admin/foods", foodData);
  return response.data;
}

export async function updateAdminFood(foodId, foodData) {
  const response = await api.put(`/admin/foods/${foodId}`, foodData);
  return response.data;
}

export async function updateAdminFoodStatus(foodId, is_available) {
  const response = await api.patch(
    `/admin/foods/${foodId}/status`,
    { is_available }
  );

  return response.data;
}

export async function deleteAdminFood(foodId) {
  const response = await api.delete(`/admin/foods/${foodId}`);
  return response.data;
}
