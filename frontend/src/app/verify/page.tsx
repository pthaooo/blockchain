"use client";
import { useState } from "react";
import { ethers } from "ethers";
import Link from "next/link";
import SupplyChainABI from "../contract.json";

export default function VerifyPage() {
  const [searchId, setSearchId] = useState("");
  const [product, setProduct] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchId) return;
    setLoading(true);
    setProduct(null);
    try {
      // Dùng RPC công khai (không cần ví)
      const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
      const contract = new ethers.Contract(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS!, SupplyChainABI.abi, provider);

      // 1. Lấy thông tin cơ bản
      const p = await contract.getProduct(searchId);
      if (p.id == 0) throw new Error("Không tìm thấy sản phẩm");
      setProduct(p);

      // 2. Lấy lịch sử chi tiết (Timeline)
      const h = await contract.getProductHistory(searchId);
      setHistory(h);

    } catch (e: any) {
      alert(e.message || "Lỗi tra cứu");
    }
    setLoading(false);
  };

  const getStatusLabel = (idx: number) => ['Đã SX', 'Đã Gửi', 'Đang Đi', 'Đã Đến', 'Đã Nhận'][idx];

  // Hàm format ngày tháng
  const formatDate = (timestamp: bigint) => {
    return new Date(Number(timestamp) * 1000).toLocaleString('vi-VN');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="text-blue-600 font-bold mb-6 inline-block">← Về trang chủ</Link>
        
        <div className="bg-white p-8 rounded-2xl shadow-lg mb-8 text-center">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Tra Cứu Nguồn Gốc Blockchain</h1>
            <p className="text-gray-500 mb-6">Nhập ID sản phẩm để xem toàn bộ hành trình minh bạch</p>
            
            <div className="flex gap-2 max-w-md mx-auto">
                <input 
                    type="number" 
                    className="flex-1 border p-3 rounded-lg outline-none focus:ring-2 ring-blue-500" 
                    placeholder="Nhập ID (VD: 1, 2...)"
                    value={searchId}
                    onChange={e => setSearchId(e.target.value)}
                />
                <button 
                    onClick={handleSearch} 
                    className="bg-black text-white px-6 py-3 rounded-lg font-bold hover:bg-gray-800"
                >
                    {loading ? "..." : "Tra cứu"}
                </button>
            </div>
        </div>

        {product && (
            <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 animate-fade-in">
                <div className="flex gap-6 mb-8 border-b pb-8">
                    <img src={product.imageURL} className="w-32 h-32 object-cover rounded-xl bg-gray-100"/>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">{product.name}</h2>
                        <p className="text-blue-600 font-bold text-lg mb-2">Ξ {ethers.formatEther(product.price)}</p>
                        <p className="text-sm text-gray-500">Danh mục: <span className="font-bold text-black">{product.category}</span></p>
                        <p className="text-sm text-gray-500">Người bán gốc: {product.manufacturer.slice(0,6)}...{product.manufacturer.slice(-4)}</p>
                    </div>
                </div>

                <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                    ⏳ Hành trình sản phẩm
                </h3>

                <div className="relative border-l-2 border-gray-200 ml-3 space-y-8 pb-4">
                    {history.map((h: any, index: number) => (
                        <div key={index} className="relative pl-8">
                            {/* Dấu chấm tròn trên dòng thời gian */}
                            <div className="absolute -left-[9px] top-0 w-4 h-4 bg-blue-600 rounded-full border-4 border-white shadow-sm"></div>
                            
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start bg-gray-50 p-4 rounded-lg">
                                <div>
			            <p className="font-bold text-blue-800 text-lg">{h.notes === "Purchased" ? "Đã Đặt Hàng" : getStatusLabel(Number(h.status))}</p>
                                    <p className="text-sm text-gray-600 mt-1">📍 {h.location}</p>
                                    <p className="text-xs text-gray-400 mt-1 italic">"{h.notes}"</p>
                                </div>
                                <div className="text-right mt-2 sm:mt-0">
                                    <p className="text-xs font-bold text-gray-500">{formatDate(h.timestamp)}</p>
                                    <p className="text-[10px] text-gray-400 mt-1">
                                        Người cập nhật: {h.shipperName ? h.shipperName : "System/Admin"}
                                    </p>
                                    <p className="text-[10px] text-gray-300 font-mono">
                                        {h.updatedByWallet.slice(0,6)}...
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
}
