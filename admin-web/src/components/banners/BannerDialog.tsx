import { useState } from "react";
import axios from "axios";
import imageCompression from "browser-image-compression";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function BannerDialog({ open, onClose, onSubmit, initialData }: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: any;
}) {
  const [form, setForm] = useState({
    title: initialData?.title || "",
    description: initialData?.description || "",
    image: initialData?.image || "",
    link: initialData?.link || "",
    order: initialData?.order || 0,
    isActive: initialData?.isActive ?? true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  // Xử lý upload file ảnh lên backend
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      // Nén ảnh trước khi upload
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1024,
        useWebWorker: true,
      });
      const formData = new FormData();
      formData.append("file", compressedFile);
      const res = await axios.post(`${API_URL}/banners/upload-image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({ ...prev, image: res.data.data.url }));
    } catch (err) {
      alert("Upload ảnh thất bại");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl p-8 w-full max-w-lg relative animate-fade-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 text-xl font-bold"
          aria-label="Đóng"
        >
          ×
        </button>
        <h3 className="text-2xl font-bold mb-6 text-blue-700 text-center">
          {initialData ? "Sửa banner" : "Thêm banner"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block font-medium mb-1">Tiêu đề <span className="text-red-500">*</span></label>
            <input name="title" value={form.title} onChange={handleChange} placeholder="Tiêu đề" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required />
          </div>
          <div>
            <label className="block font-medium mb-1">Mô tả</label>
            <textarea name="description" value={form.description} onChange={handleChange} placeholder="Mô tả" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none resize-none" rows={2} />
          </div>
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <label className="block font-medium mb-1">Ảnh <span className="text-red-500">*</span></label>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
              {form.image && (
                <img src={form.image} alt="preview" className="h-16 w-24 object-cover rounded-lg border mt-2" />
              )}
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block font-medium mb-1">Link</label>
              <input name="link" value={form.link} onChange={handleChange} placeholder="Link" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
            <div className="w-32">
              <label className="block font-medium mb-1">Thứ tự</label>
              <input name="order" type="number" value={form.order} onChange={handleChange} placeholder="Thứ tự" className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input name="isActive" type="checkbox" checked={form.isActive} onChange={handleChange} className="accent-blue-600 w-5 h-5" />
            <span className="font-medium">Hiển thị banner</span>
          </div>
          <div className="flex gap-2 justify-end mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg font-medium hover:bg-gray-300">Hủy</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Lưu</button>
          </div>
        </form>
      </div>
    </div>
  );
}
