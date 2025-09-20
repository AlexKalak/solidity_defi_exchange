import type { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import dotenv from "dotenv"
dotenv.config()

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
      },
      chains: {
        // Configure hardforks for chain ID 56 (BSC)
        56: {
          hardforkHistory: {
            "constantinople": 0,
            "petersburg": 0,
            "istanbul": 0,
            "muirGlacier": 0,
            "berlin": 0,
            "london": 0,
            // Add other hardforks and their activation block numbers here
          },
        },
      }
    }
    // local: {
    //   url: "http://127.0.0.1:8545",
    //   accounts: [
    //     "0xdf57089febbacf7ba0bc227dafbffa9fc08a93fdc68e1e42411a14efcf23656e",
    //     "0xde9be858da4a475276426320d5e9262ecfc3ba460bfac56360bfa6c4c28b4ee0"
    //   ],
    //   chains: {
    //     // Configure hardforks for chain ID 56 (BSC)
    //     56: {
    //       hardforkHistory: {
    //         "constantinople": 0,
    //         "petersburg": 0,
    //         "istanbul": 0,
    //         "muirGlacier": 0,
    //         "berlin": 0,
    //         "london": 0,
    //         // Add other hardforks and their activation block numbers here
    //       },
    //     },
    //   }
    // }
  }
}

export default config;
