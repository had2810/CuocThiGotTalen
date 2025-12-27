import axios from "axios";
import { API_URL } from "../lib/api";

export const bannerService = {
  async getAll() {
    const res = await axios.get(`${API_URL}/banners`);
    return res.data.data;
  },
  async getById(id: string) {
    const res = await axios.get(`${API_URL}/banners/${id}`);
    return res.data.data;
  },
  async create(data: any) {
    const res = await axios.post(`${API_URL}/banners`, data);
    return res.data.data;
  },
  async update(id: string, data: any) {
    const res = await axios.put(`${API_URL}/banners/${id}`, data);
    return res.data.data;
  },
  async remove(id: string) {
    const res = await axios.delete(`${API_URL}/banners/${id}`);
    return res.data.data;
  },
};
