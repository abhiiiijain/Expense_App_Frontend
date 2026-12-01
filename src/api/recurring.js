import { apiClient } from "./client";

export async function fetchRecurring() {
  const { data } = await apiClient.get("recurring?active=true");
  return data.recurring || [];
}

export async function createRecurring(payload) {
  const { data } = await apiClient.post("recurring", payload);
  return data;
}

export async function updateRecurring(id, payload) {
  const { data } = await apiClient.patch(`recurring/${id}`, payload);
  return data;
}

export async function fulfillRecurring(id, monthKey) {
  const { data } = await apiClient.post(`recurring/${id}/fulfill`, { monthKey });
  return data;
}
