import type { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import dotenv from "dotenv"
dotenv.config()
import "hardhat-gas-reporter"

// const mainnet_url = process.env.MAINNET_PROVIDER_ETH!;
const mainnet_url = process.env.MAINNET_PROVIDER_ETH!;
const private_key = process.env.PRIVATE_KEY!;

const config: HardhatUserConfig = {
  solidity: {
    compilers: [{ version: "0.8.10" }, { version: "0.8.13" }],
  },
  networks: {
    hardhat: {
      forking: {
        url: mainnet_url,
        // blockNumber: 23814251,
      },
      chains: {
        // Configure hardforks for chain ID 56 (BSC)
        // 56: {
          // hardforkHistory: {
            // "berlin": 0,
          // },
        // },
      }
    },
    local: {
      url: "http://127.0.0.1:8545",
      accounts: [
        "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
      ],
      chains: {
        // Configure hardforks for chain ID 56 (BSC)
        56: {
          hardforkHistory: {
            "berlin": 0,
          },
        },
      }
    }
  }
}

export default config;
