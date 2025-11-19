import { loadFixture } from "@nomicfoundation/hardhat-network-helpers"

import { expect } from "chai";
import { ethers, network } from "hardhat"

import { abi as abiFlashloan } from "../artifacts/contracts/FlashLoan.sol/FlashLoan.json"
import { BigNumberish } from "ethers";
import { get } from "http";

const UNISWAP_FACTORY_V2 = "0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f ";

const BSC_FLASH_POOLS = {
  WBNB_USDT: "0x172fcd41e0913e95784454622d1c3724f546f849"
}

const ETH_FLASH_POOLS = {
  WETH_USDC: "0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640",
}

const ETH_TOKENS =  {
  BUSD: "0x4fabb145d64652a948d72533023f6e7a623c7c53",
  COW: "0xdef1ca1fb7fbcdc777520aa7f396b4e015f497ab",
  SOL: "0xd31a59c85ae9d8edefec411d448f90841571b89c",
  USDT: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  WBTC: "0x2260fac5e5542a773aa44fbcfedf7c193bc2c599",
  WETH: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  PRIME: "0xb23d80f5fefcddaa212212f028021b41ded428cf",
  DAI: "0x6b175474e89094c44da98b954eedeac495271d0f",
  USDC: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  UNI: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984",
  ONEINCH: "0x111111111117dc0aa78b770fa6a738034120c302",
  AAVE: "0x7fc66500c84a76ad7e9c93437bfc5ac33e2ddae9",
}

const ETH_DECIMALS = {
  [ETH_TOKENS.BUSD]: 18,
  [ETH_TOKENS.COW]: 18,
  [ETH_TOKENS.SOL]: 9,
  [ETH_TOKENS.DAI]: 18,
  [ETH_TOKENS.USDT]: 18,
  [ETH_TOKENS.WBTC]: 8,
  [ETH_TOKENS.WETH]: 18,
  [ETH_TOKENS.PRIME]: 18,
  [ETH_TOKENS.ONEINCH]: 18,
}

const ETH_WHALES = {
  [ETH_TOKENS.BUSD]: "0xA74E8aE2F83d2564Af25420Ad4D6A7Fe224B053F",
  [ETH_TOKENS.COW]: "0x445cc6C3D51EB0a63395a613a0960c7922bCA0d6",
  [ETH_TOKENS.SOL]: "0xa1062cb3C45214a46F916a35bef1B6DB8fcE6e99",
  [ETH_TOKENS.DAI]: "0x604981db0C06Ea1b37495265EDa4619c8Eb95A3D",
  [ETH_TOKENS.WBTC]: "0xb554491fB33B0a554723702e126c7460721c80cf",
  [ETH_TOKENS.PRIME]: "0xA4Bd2277eCA56fFfBc9C2DA6904f29B44F0c2500",
  [ETH_TOKENS.ONEINCH]: "0xd3662b51DDAa512420949A9e5eba28f02709bD30",
  [ETH_TOKENS.WETH]: "0x51C72848c68a965f66FA7a88855F9f7784502a7F",
}


const BSC_WHALES = {
  WBNB: "0x98cF4F4B03a4e967D54a3d0aeC9fCA90851f2Cca",
}

const BSC_TOKENS = {
  WBNB: "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",
  GIGGLE: "0x20d6015660b3fe52e6690a889b5c51f69902ce0e",
  PEGGED_USDT: "0x55d398326f99059ff775485246999027b3197955",
  KILO: "0x503fa24b7972677f00c4618e5fbe237780c1df53"
}



// const SWAP_TOKEN1 =WETH

describe("BinanceFlashloanPancakeSwapV3", function () {
  describe("Deployment and Testing", function () {
    const tokens = [
      ETH_TOKENS.BUSD,
      ETH_TOKENS.DAI,
      ETH_TOKENS.USDC,
    ]

    const pools = [
      {
        poolAddress: "0x58b8a1cae4c8eede897c0c9987ff4b5714ef3975",
        isV3: true
      },
      {
        poolAddress: "0x6c6bc977e13df9b0de53b251522280bb72383700",
        isV3: true
      },
      {
        poolAddress: "0x00cef0386ed94d738c8f8a74e8bfd0376926d24c",
        isV3: true
      },
    ]

  const amount = getAmount("9", ETH_DECIMALS[tokens[0]]);
    // const amount = "3337541648492637"

    this.timeout(240000);
    if (!ETH_WHALES[tokens[0]]) {
      console.error("No whale for the first token in the pair");
      return;
    }

    it("Deployes and performs arbitrage", async function () {
      await makeArbitrage(
        ETH_WHALES[tokens[0]],
        tokens, 
        pools,
        amount,
        ETH_FLASH_POOLS.WETH_USDC
      )
    })
  })
})

function getAmount(num: string, decimals: number): BigNumberish {
  return ethers.utils.parseUnits(num, decimals);
}

async function create_whale(swapToken0: string, whaleAddress: string) {
  const provider = ethers.provider;
  console.log(provider)

  const signer = (await ethers.getSigners())[0]

  const feeData = await provider.getFeeData();

  if(!feeData.maxFeePerGas || !feeData.maxPriorityFeePerGas) {
    throw new Error("No fee data");
  }

  const tx = await signer.sendTransaction({
    to: whaleAddress,
    value: ethers.utils.parseUnits("10", 'ether'),
    maxFeePerGas: feeData.maxFeePerGas,
    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas
  });

  const whaleBalance = await provider.getBalance(whaleAddress);
  console.log("INITIALLY BALANCE: ", whaleBalance)

  expect(whaleBalance).not.eql("0");

  await network.provider.request({
    method: "hardhat_impersonateAccount",
    params: [whaleAddress]
  })

  const whaleWallet = ethers.provider.getSigner(whaleAddress);
  expect(await whaleWallet.getBalance()).not.eql("0");
  console.log(await whaleWallet.getBalance());

  //Ensure BUSD balance
  const abi = [
    "function balanceOf(address _owner) view returns (uint256 balance)",
    "function name() view returns (string)"
  ];


  const contractWBNB = new ethers.Contract(swapToken0, abi, whaleWallet);
  const balanceSwapToken = await contractWBNB.balanceOf(whaleAddress)
  console.log("BALANCE SWAP_TOKEN: ", balanceSwapToken)

  expect(balanceSwapToken).not.eql("0");
  return { whaleWallet }
}


async function makeArbitrage(whale: string, tokens: string[], pools: { poolAddress: string, isV3: boolean }[], amount: BigNumberish, flashPool: string) {
      if (tokens.length === 0 || tokens.length !== pools.length) {
        throw new Error("Tokens and pools arrays must be of the same non-zero length");
      }

      const whaleFunc =() => create_whale(tokens[0], whale) 

      const {whaleWallet} = await loadFixture(whaleFunc);

      const FlashLoan = await ethers.getContractFactory("FlashLoan");
      let flashLoan = await FlashLoan.deploy();
      await flashLoan.deployed()
      console.log("FLASH LOAN DEPLOYED ", flashLoan.address)


      const abi = [
        "function transfer(address _to, uint256 _value) public returns (bool success)",
        "function balanceOf(address _owner) view returns (uint256 balance)"
      ];


      const transferSwapTokenContract = new ethers.Contract(tokens[0], abi, whaleWallet);

      const swapTokenBalance = await transferSwapTokenContract.balanceOf(whale)
      console.log(": ", swapTokenBalance)

      const tx = await transferSwapTokenContract.transfer(flashLoan.address, amount);
      await tx.wait();

      console.log("BLOCK NUMBER: ", ethers.provider.blockNumber)

      let txFlashloan = await flashLoan.flashloanRequest(
        // [AGLD, WETH],
        // [REVV, SAND, WETH],
        tokens,
        pools,
        flashPool,
        amount,
      )

}