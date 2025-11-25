"use client";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import Link from "next/link";
import SupplyChainABI from "../contract.json";

export default function ShipperPage() {
  const [form, setForm] = useState({ id: "", status: "1", loc: "", notes: "", shipperName: "" });
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => { loadOrders(); }, []);

  const loadOrders = async () => {
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL;
      const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;

      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const contract = new ethers.Contract(contractAddress, SupplyChainABI.abi, provider);

      const count = await contract.productCount();
      const items = [];
      for (let i = 1; i <= Number(count); i++) {
        const p = await contract.products(i);
        if (p.id > 0 && Number(p.status) < 4 && p.isForSale === false) {
           items.push(p);
        }
      }
      setOrders(items.reverse());
    } catch (e) { console.error("Lỗi load:", e); }
  };

  const handleUpdate = async () => {
    if (!form.id || !form.shipperName) return alert("Nhập đủ ID và Tên Shipper");
    setLoading(true);
    try {
      const res = await fetch("/api/shipper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: Number(form.id),
          status: Number(form.status),
          location: form.loc || "Đang di chuyển",
          notes: form.notes,
          shipperName: form.shipperName 
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert("Thành công!");
        loadOrders();
        setForm(prev => ({ ...prev, notes: "", loc: "" }));
      } else { alert("Lỗi: " + data.error); }
    } catch (e) { alert("Lỗi Server"); }
    setLoading(false);
  };

  // Label trạng thái hiển thị cho Shipper dễ hiểu
  const getStatusLabel = (idx: number) => {
      // Nếu Status là 0 (Manufactured) nhưng đã lọt vào đây (đã bán) -> Gọi là Chờ lấy hàng
      if (idx === 0) return "Khách vừa đặt (Chờ lấy)";
      return ['Chờ lấy hàng', 'Đã lấy (Đang đi)', 'Đang giao', 'Đã đến nơi', 'Khách đã nhận'][idx];
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* DANH SÁCH ĐƠN HÀNG */}
            <div className="md:col-span-8 bg-white p-6 rounded-xl shadow h-fit">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-xl font-bold text-blue-800">📦 Nhiệm vụ giao hàng ({orders.length})</h1>
                    <Link href="/" className="text-sm text-gray-400 hover:text-blue-600">Về trang chủ</Link>
                </div>
                
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="p-3 text-gray-500">ID</th>
                            <th className="p-3 text-gray-500">Sản phẩm / Vị trí</th>
                            <th className="p-3 text-gray-500">Trạng thái</th>
                            <th className="p-3 text-gray-500">Tác vụ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((p: any) => (
                            <tr key={p.id} className="border-b hover:bg-gray-50 transition">
                                <td className="p-3 font-bold">#{p.id}</td>
                                <td className="p-3">
                                    <div className="font-bold">{p.name}</div>
                                    <div className="text-xs text-gray-500">📍 {p.location}</div>
                                </td>
                                <td className="p-3">
                                    <span className={`font-bold px-2 py-1 rounded text-xs 
                                        ${Number(p.status) === 0 ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                        {getStatusLabel(Number(p.status))}
                                    </span>
                                </td>
                                <td className="p-3">
                                    <button onClick={() => setForm({...form, id: p.id})} className="bg-black text-white px-3 py-1 rounded hover:bg-gray-800 text-xs font-bold shadow">
                                        Chọn xử lý
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {orders.length === 0 && (
                    <div className="text-center p-10 text-gray-400 bg-gray-50 rounded mt-4 border border-dashed">
                        <p>Chưa có đơn hàng nào cần giao.</p>
                        <p className="text-xs mt-1">(Chỉ hiện đơn khi khách đã bấm Mua)</p>
                    </div>
                )}
            </div>

            {/* FORM CẬP NHẬT */}
            <div className="md:col-span-4 bg-white p-6 rounded-xl shadow h-fit sticky top-6 border border-gray-200">
                <h2 className="font-bold mb-4 border-b pb-2 text-gray-800">Cập nhật vận đơn</h2>
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-gray-400 block mb-1">ĐƠN HÀNG ĐANG CHỌN</label>
                        <input className="w-full bg-gray-100 border p-3 rounded font-bold text-blue-800" value={form.id} readOnly placeholder="Chọn từ danh sách..." />
                    </div>
                    
                    <div>
                        <label className="text-xs font-bold text-gray-400 block mb-1">TÊN SHIPPER</label>
                        <input className="w-full border p-3 rounded" placeholder="Nhập tên của bạn" value={form.shipperName} onChange={e => setForm({...form, shipperName: e.target.value})} />
                    </div>

                    <div>
                        <label className="text-xs font-bold text-gray-400 block mb-1">HÀNH ĐỘNG</label>
                        <select className="w-full border p-3 rounded bg-white" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                            <option value="1">Đã đến lấy hàng (Shipped)</option>
                            <option value="2">Đang trên đường giao (In Transit)</option>
                            <option value="3">Đã giao đến nơi (Delivered)</option>
                        </select>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-gray-400 block mb-1">VỊ TRÍ MỚI</label>
                        <input className="w-full border p-3 rounded" placeholder="VD: Kho Quận 1..." value={form.loc} onChange={e => setForm({...form, loc: e.target.value})} />
                    </div>

                    <button 
                        onClick={handleUpdate} 
                        disabled={loading || !form.id} 
                        className={`w-full text-white py-3 rounded-lg font-bold shadow-lg transition transform hover:scale-[1.02] 
                            ${loading || !form.id ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        {loading ? "Đang xử lý..." : "CẬP NHẬT TRẠNG THÁI"}
                    </button>
                    {!form.id && <p className="text-xs text-red-400 text-center">← Vui lòng chọn đơn hàng bên trái trước</p>}
                </div>
            </div>
        </div>
    </div>
  );
}
