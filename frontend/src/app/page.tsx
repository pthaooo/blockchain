"use client";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import Link from "next/link";
import SupplyChainABI from "./contract.json";

const CONTRACT_ADDRESS = SupplyChainABI.address;

export default function Home() {
  const [account, setAccount] = useState<string | null>(null);
  const [contract, setContract] = useState<any>(null);

  // Dữ liệu sản phẩm
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  
  // Danh mục (Được quét tự động từ dữ liệu sản phẩm)
  const [categories, setCategories] = useState<string[]>([]);

  // Bộ lọc & Sắp xếp
  const [selectedCat, setSelectedCat] = useState("All");
  const [sortOption, setSortOption] = useState("newest");

  // Form Mint (Tạo sản phẩm)
  const [form, setForm] = useState({ 
    name: "", 
    cat: "", // Để trống để người dùng tự nhập
    desc: "", 
    loc: "Vietnam", 
    price: "", 
    image: "" 
  });
  const [loading, setLoading] = useState(false);

  // 1. Khởi tạo & Lắng nghe thay đổi ví
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (accs: string[]) => {
          setAccount(accs[0]);
          window.location.reload(); // Reload trang khi đổi ví để cập nhật state
      });
      connectWallet();
    }
  }, []);

  // 2. Mỗi khi người dùng đổi bộ lọc/sắp xếp -> Chạy lại hàm lọc
  useEffect(() => {
    applyFilterSort(products);
  }, [selectedCat, sortOption, products]);

  // --- KẾT NỐI VÍ ---
  const connectWallet = async () => {
    if (!window.ethereum) return;
    try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const c = new ethers.Contract(CONTRACT_ADDRESS, SupplyChainABI.abi, signer);

        setAccount(await signer.getAddress());
        setContract(c);
        loadData(c);
    } catch (e) {
        console.log("Chưa kết nối ví");
    }
  };

  // --- TẢI DỮ LIỆU TỪ BLOCKCHAIN ---
  const loadData = async (c: any) => {
    try {
        const count = await c.productCount();
        const items = [];
        const uniqueCats = new Set<string>(); // Dùng Set để lọc danh mục trùng

        // Duyệt qua tất cả sản phẩm
        for (let i = 1; i <= Number(count); i++) {
            const p = await c.products(i);
            // Chỉ lấy sản phẩm ĐANG BÁN (isForSale = true)
            if (p.id > 0 && p.isForSale) {
                items.push(p);
                // Thu thập danh mục
                if (p.category) uniqueCats.add(p.category);
            }
        }
        
        // Cập nhật State
        setProducts(items);
        setCategories(["All", ...Array.from(uniqueCats)]); // Chuyển Set thành Array
        
    } catch (err) { console.error(err); }
  };

  // --- LOGIC LỌC & SẮP XẾP ---
  const applyFilterSort = (items: any[]) => {
      let result = [...items];

      // 1. Lọc theo danh mục
      if (selectedCat !== "All") {
          result = result.filter(p => p.category === selectedCat);
      }

      // 2. Sắp xếp
      if (sortOption === "newest") result.sort((a, b) => Number(b.id) - Number(a.id));
      if (sortOption === "oldest") result.sort((a, b) => Number(a.id) - Number(b.id));
      if (sortOption === "price_asc") result.sort((a, b) => Number(a.price) - Number(b.price));
      if (sortOption === "price_desc") result.sort((a, b) => Number(b.price) - Number(a.price));

      setFilteredProducts(result);
  };

  // --- TẠO SẢN PHẨM (MINT) ---
  const handleCreate = async () => {
    if (!contract) return alert("Vui lòng kết nối ví!");
    if (!form.name || !form.price || !form.cat) return alert("Vui lòng nhập đủ thông tin!");

    setLoading(true);
    try {
      const tx = await contract.createProduct(
          form.name,
          form.cat, // Danh mục tự nhập
          form.desc,
          form.loc,
          form.image,
          ethers.parseEther(form.price)
      );
      await tx.wait();
      alert("Đã đăng bán thành công!");
      
      // Reset form
      setForm({ name: "", cat: "", desc: "", loc: "Vietnam", price: "", image: "" });
      loadData(contract); // Load lại dữ liệu
    } catch (e: any) { 
        alert("Lỗi tạo sản phẩm: " + (e.reason || e.message)); 
    }
    setLoading(false);
  };

  // --- MUA SẢN PHẨM ---
  const handleBuy = async (id: number, priceVal: bigint) => {
    if (!contract) return alert("Vui lòng kết nối ví!");
    try {
      const tx = await contract.purchaseProduct(id, { value: priceVal });
      await tx.wait();
      alert("Mua thành công! Kiểm tra trong 'Kho của tôi'.");
      loadData(contract); // Reload lại sàn
    } catch (e: any) { 
        console.error(e);
        // Hiển thị lỗi chi tiết từ Smart Contract
        const reason = e.reason || e.message || "Lỗi không xác định";
        alert("Không thể mua hàng: " + reason); 
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-20">
      {/* HEADER / NAVBAR */}
      <nav className="bg-white shadow px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2">
             <span className="text-2xl">🛍️</span>
             <h1 className="text-xl font-bold text-blue-600">NFT Market</h1>
        </div>
        
        <div className="flex gap-4 items-center">
            <Link href="/verify" className="text-sm font-bold text-gray-500 hover:text-blue-600">🔍 Tra cứu</Link>
            <Link href="/my-assets" className="text-sm font-bold text-gray-500 hover:text-blue-600">📦 Kho của tôi</Link>
            
            <button onClick={connectWallet} className="bg-black text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-gray-800 transition">
                {account ? `Ví: ${account.slice(0,6)}...` : "Kết nối Ví"}
            </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6">
        
        {/* FORM MINT (Chỉ hiện khi đã kết nối ví) */}
        {account && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8 animate-fade-in">
                <h3 className="font-bold text-lg mb-4 text-gray-800">📝 Đăng Bán Sản Phẩm Mới</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input className="border p-2 rounded w-full" placeholder="Tên Sản Phẩm" value={form.name} onChange={e=>setForm({...form, name: e.target.value})}/>
                    
                    {/* INPUT DANH MỤC THÔNG MINH (DATALIST) */}
                    <div className="relative">
                        <input 
                            list="cat-suggestions" 
                            className="border p-2 rounded w-full" 
                            placeholder="Nhập hoặc chọn Danh mục" 
                            value={form.cat} 
                            onChange={e=>setForm({...form, cat: e.target.value})}
                        />
                        <datalist id="cat-suggestions">
                            {categories.filter(c => c !== "All").map(c => <option key={c} value={c} />)}
                            <option value="Electronics" />
                            <option value="Fashion" />
                            <option value="Art" />
                            <option value="Food" />
                        </datalist>
                    </div>

                    <input className="border p-2 rounded w-full" placeholder="Link Ảnh (URL)" value={form.image} onChange={e=>setForm({...form, image: e.target.value})}/>
                    <input className="border p-2 rounded w-full" placeholder="Giá bán (ETH)" type="number" value={form.price} onChange={e=>setForm({...form, price: e.target.value})}/>
                    <input className="border p-2 rounded w-full col-span-2" placeholder="Mô tả chi tiết sản phẩm" value={form.desc} onChange={e=>setForm({...form, desc: e.target.value})}/>
                    
                    <button onClick={handleCreate} disabled={loading} className="col-span-2 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">
                        {loading ? "Đang xử lý Blockchain..." : "Đăng Bán Ngay"}
                    </button>
                </div>
            </div>
        )}

        {/* TOOLBAR: LỌC & SẮP XẾP */}
        <div className="flex flex-wrap gap-4 mb-6 bg-white p-4 rounded-xl shadow-sm items-center border border-gray-100">
            <div className="flex items-center gap-2">
                <label className="text-sm font-bold text-gray-500">Danh mục:</label>
                <select className="border p-2 rounded bg-gray-50 outline-none focus:ring-2 ring-blue-200" value={selectedCat} onChange={e => setSelectedCat(e.target.value)}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>
            <div className="flex items-center gap-2">
                <label className="text-sm font-bold text-gray-500">Sắp xếp:</label>
                <select className="border p-2 rounded bg-gray-50 outline-none focus:ring-2 ring-blue-200" value={sortOption} onChange={e => setSortOption(e.target.value)}>
                    <option value="newest">Mới nhất</option>
                    <option value="oldest">Cũ nhất</option>
                    <option value="price_asc">Giá tăng dần</option>
                    <option value="price_desc">Giá giảm dần</option>
                </select>
            </div>
            <div className="ml-auto text-gray-500 text-sm italic">
                Hiển thị <b>{filteredProducts.length}</b> sản phẩm
            </div>
        </div>

        {/* GRID SẢN PHẨM */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredProducts.map((p: any) => (
                <div key={p.id} className="bg-white rounded-2xl border hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full">
                    <div className="h-56 w-full bg-gray-100 relative group">
                        <img 
                            src={p.imageURL || "https://via.placeholder.com/300"} 
                            alt={p.name} 
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            onError={(e:any) => e.target.src = "https://via.placeholder.com/300?text=No+Image"} // Xử lý ảnh lỗi
                        />
                        <span className="absolute top-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded backdrop-blur-md">
                            #{p.id}
                        </span>
                    </div>
                    
                    <div className="p-5 flex flex-col flex-grow">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg truncate pr-2 text-gray-800">{p.name}</h3>
                            <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100 uppercase font-bold tracking-wide">
                                {p.category}
                            </span>
                        </div>
                        
                        <p className="text-sm text-gray-500 mb-4 line-clamp-2 flex-grow">{p.description}</p>
                        
                        <div className="pt-4 border-t border-dashed flex justify-between items-center mt-auto">
                            <div>
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Giá bán</p>
                                <span className="text-blue-600 font-extrabold text-xl">Ξ {ethers.formatEther(p.price)}</span>
                            </div>
                            
                            {/* Nút Mua: Ẩn nếu là hàng của chính mình */}
                            {account?.toLowerCase() === p.currentOwner.toLowerCase() ? (
                                <button disabled className="bg-gray-100 text-gray-400 px-4 py-2 rounded-lg text-sm font-bold cursor-not-allowed">
                                    Của bạn
                                </button>
                            ) : (
                                <button 
                                    onClick={() => handleBuy(p.id, p.price)} 
                                    className="bg-black text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 hover:scale-105 transition-transform shadow-lg"
                                >
                                    MUA NGAY
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            ))}
            
            {filteredProducts.length === 0 && (
                <div className="col-span-3 text-center py-20 bg-white rounded-2xl border border-dashed">
                    <p className="text-gray-400 text-lg">Chưa có sản phẩm nào trong danh mục này.</p>
                </div>
            )}
        </div>
      </main>
    </div>
  );
}
