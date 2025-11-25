require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config(); // Nạp biến môi trường từ file .env

const SEPOLIA_URL = process.env.SEPOLIA_URL;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.20",
  networks: {
    // Mạng Local cũ
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    // Thêm mạng Sepolia mới
    sepolia: {
      url: SEPOLIA_URL,
      accounts: [PRIVATE_KEY], // Hardhat sẽ dùng ví này để deploy
    },
  },
};
