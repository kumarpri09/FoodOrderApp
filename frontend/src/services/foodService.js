import api from "./api";

export async function fetchFoods() {
  const response = await api.get("/foods");
  return response.data.data;
}

export async function fetchRestaurants() {
  const response = await api.get("/restaurants");
  return response.data.data;
}
