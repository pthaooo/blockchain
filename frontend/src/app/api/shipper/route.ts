import { NextResponse } from "next/server";
import { ethers } from "ethers";
import SupplyChainABI from "../../contract.json"; 

// Hàm xử lý POST request từ trang Shipper
export async function POST(req: Request) {
  try {
    const { id, status, location, notes, shipperName } = await req.json();

    // Kiểm tra biến môi trường
    if (!process.env.NEXT_PUBLIC_RELAYER_PRIVATE_KEY || !process.env.NEXT_PUBLIC_CONTRACT_ADDRESS) {
      return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
    }

    // 1. Setup Provider & Wallet (Relayer)
    const provider = new ethers.JsonRpcProvider(process.env.NEXT_PUBLIC_RPC_URL);
    const wallet = new ethers.Wallet(process.env.NEXT_PUBLIC_RELAYER_PRIVATE_KEY, provider);
    
    // 2. Kết nối Contract
    const contract = new ethers.Contract(
      process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
      SupplyChainABI.abi,
      wallet
    );

    // 3. Thực hiện Transaction (Server trả gas)
    // Lưu ý: shipperName được truyền vào để ghi log on-chain
    console.log(`[Relayer] Updating Product #${id} by ${shipperName}...`);
    
    const tx = await contract.updateStatus(
        id, 
        status, 
        location, 
        notes || "Shipper Update", 
        shipperName || "Unknown Shipper"
    );
    
    await tx.wait(); // Chờ xác nhận

    return NextResponse.json({ success: true, txHash: tx.hash });

  } catch (error: any) {
    console.error("Relayer Error:", error);
    return NextResponse.json({ error: error.reason || error.message }, { status: 500 });
  }
}
