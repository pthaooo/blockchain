"use client";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import Link from "next/link";
import SupplyChainABI from "../contract.json"; 

export default function MyAssets() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState<any>(null);
  const [myProducts, setMyProducts] = useState<any[]>([]);
  
  // State Popup
  const [resellId, setResellId] = useState<number | null>(null);
  const [resellPrice, setResellPrice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (window.ethereum) {
        window.ethereum.request({ method: "eth_requestAccounts" })
        .then((accs: string[]) => {
            setAccount(accs[0]);
            connectAndLoad(accs[0]);
        });
        window.ethereum.on("accountsChanged", (accs: string[]) => {
            setAccount(accs[0]);
            connectAndLoad(accs[0]);
        });
    }
  }, []);

  const connectAndLoad = async (userAddr: string) => {
     const provider = new ethers.BrowserProvider(window.ethereum);
     const signer = await provider.getSigner();
     const c = new ethers.Contract(SupplyChainABI.address, SupplyChainABI.abi, signer);
     setContract(c);

     const count = await c.productCount();
     const items = [];
     for (let i = 1; i <= Number(count); i++) {
         const p = await c.products(i);
         if (p.currentOwner.toLowerCase() === userAddr.toLowerCase()) {
             items.push(p);
         }
     }
     setMyProducts(items.reverse());
  };

  // 1. HÀM XÁC NHẬN ĐÃ NHẬN HÀNG (Status 3 -> 4)
  const handleConfirmReceived = async (id: number) => {
      if (!contract) return;
      setLoading(true);
      try {
          // Status 4 = Received
          // Gọi trực tiếp Smart Contract (Người mua tự trả gas để xác nhận quyền sở hữu)
          const tx = await contract.updateStatus(
              id, 
              4, // Status: Received
              "Tại nhà khách hàng", 
              "Khách đã xác nhận nhận hàng", 
              "Owner Confirmed" 
          );
          await tx.wait();
          alert("Xác nhận thành công! Giờ bạn có thể bán lại.");
          connectAndLoad(account);
      } catch (e: any) { alert("Lỗi: " + (e.reason || e.message)); }
      setLoading(false);
  };

  // 2. HÀM BÁN LẠI
  const handleResell = async () => {
      if (!resellId || !resellPrice) return alert("Nhập giá hợp lệ!");
      setLoading(true);
      try {
          const tx = await contract.listForSale(resellId, ethers.parseEther(resellPrice));
          await tx.wait();
          alert("Đã đăng bán lại thành công!");
          setResellId(null);
          setResellPrice("");
          connectAndLoad(account);
      } catch (e: any) { alert("Lỗi: " + e.message); }
      setLoading(false);
  };

  const statusLabels = ["Mới SX", "Shipper Đã Lấy", "Đang Giao", "Đã Đến Nơi", "Đã Nhận Hàng"];
  const statusColors = ["bg-gray-100", "bg-blue-100", "bg-orange-100", "bg-purple-100", "bg-green-100 text-green-800"];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
        <Link href="/" className="text-blue-600 font-bold mb-4 inline-block">← Quay lại Chợ</Link>
        <h1 className="text-2xl font-bold mb-6">Tài sản NFT của tôi</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {myProducts.map((p: any) => {
                const status = Number(p.status);
                return (
                <div key={p.id} className="bg-white rounded-xl border p-4 shadow-sm relative group">
                    <img src={p.imageURL} className="h-40 w-full object-cover rounded-lg mb-3"/>
                    <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">ID: #{p.id}</div>
                    
                    <h3 className="font-bold truncate">{p.name}</h3>
                    <p className="text-sm text-gray-500 mb-2">
                        Trạng thái: <span className={`px-2 py-0.5 rounded text-xs font-bold ${statusColors[status] || "bg-gray-100"}`}>
                            {statusLabels[status]}
                        </span>
                    </p>
                    
                    {/* --- LOGIC NÚT BẤM (QUAN TRỌNG) --- */}
                    {p.isForSale ? (
                        <div className="bg-yellow-50 text-yellow-700 text-center text-xs font-bold py-2 rounded border border-yellow-200">
                            ĐANG TREO BÁN: {ethers.formatEther(p.price)} ETH
                        </div>
                    ) : (
                        <>
                            {/* Nếu Status = 3 (Đã đến) -> Hiện nút Xác Nhận */}
                            {status === 3 && (
                                <button 
                                    onClick={() => handleConfirmReceived(p.id)}
                                    disabled={loading}
                                    className="w-full bg-green-600 text-white py-2 rounded font-bold text-sm hover:bg-green-700 shadow animate-pulse"
                                >
                                    {loading ? "Đang xử lý..." : "XÁC NHẬN ĐÃ NHẬN"}
                                </button>
                            )}

                            {/* Nếu Status = 4 (Đã nhận) -> Hiện nút Bán Lại */}
                            {status === 4 && (
                                <button 
                                    onClick={() => setResellId(p.id)}
                                    className="w-full bg-blue-600 text-white py-2 rounded font-bold text-sm hover:bg-blue-700"
                                >
                                    BÁN LẠI
                                </button>
                            )}

                            {/* Các trường hợp còn lại */}
                            {status < 3 && (
                                <div className="text-center text-xs text-gray-400 py-2 bg-gray-50 rounded">
                                    Đang vận chuyển...
                                </div>
                            )}
                        </>
                    )}
                </div>
            )})}
            {myProducts.length === 0 && <p className="text-gray-500">Bạn chưa sở hữu NFT nào.</p>}
        </div>

        {/* POPUP RESELL */}
        {resellId && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded-xl w-96 shadow-2xl">
                    <h3 className="font-bold text-lg mb-4 text-center">Định giá bán lại</h3>
                    <input 
                        type="number" 
                        placeholder="Giá bán (ETH)" 
                        className="w-full border p-3 rounded-lg mb-4"
                        value={resellPrice}
                        onChange={e => setResellPrice(e.target.value)}
                    />
                    <div className="flex gap-2">
                        <button onClick={handleResell} className="flex-1 bg-blue-600 text-white py-2 rounded font-bold">Đăng bán</button>
                        <button onClick={() => setResellId(null)} className="flex-1 bg-gray-200 text-gray-700 py-2 rounded font-bold">Hủy</button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
}
