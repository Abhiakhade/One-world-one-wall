import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api",
  timeout: 12000,
});

export async function fetchCampaignBootstrap() {
  const { data } = await api.get("/campaign/bootstrap");
  return data;
}

export async function fetchHomepageData() {
  const { data } = await api.get("/campaign/homepage");
  return data;
}
