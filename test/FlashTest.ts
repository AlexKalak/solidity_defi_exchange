import { loadFixture } from "@nomicfoundation/hardhat-network-helpers"

import { expect } from "chai";
import { ethers, network } from "hardhat"

import { abi as abiFlashloan } from "../artifacts/contracts/FlashLoan.sol/FlashLoan.json"

//OPEN WHALE
const WHALE_ADDR_OPEN = "0x9Ee04b5411dcA074EBa51d7207d0e95185C9fB20";

//USDC WHALE
const WHALE_ADDR_USDC = "0x01b8697695EAb322A339c4bf75740Db75dc9375E";

//WBNB WHALE
const WHALE_ADDR_WBNB = "0x98cF4F4B03a4e967D54a3d0aeC9fCA90851f2Cca";

//BINANCE_PEG_BSC_USD WHALE
const WHALE_ADDR_BINANCE_PEG_BSC_USD= "0x0D31F1bA49C099D2D9799e9B9daCc3E724ffFF4C";

const WHALE_ADDR= WHALE_ADDR_USDC;

//BSC
// const WBNB = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";
// const BUSD = "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56";
// const CAKE = "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82";
// const OPEN = "0xa227cc36938f0c9e09ce0e64dfab226cad739447"
// const USDT = "0x2B90E061a517dB2BbD7E39Ef7F733Fd234B494CA"

const WBNB = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";
const BUSD = "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56";
const CAKE = "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82";


const AAVE = "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9"
const OPEN = "0xa227cc36938f0c9e09ce0e64dfab226cad739447"
const USDT = "0xdAC17F958D2ee523a2206206994597C13D831ec7"
const USDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"

const WETH = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2"

const BINANCE_PEG_BSC_USD = "0x55d398326f99059fF775485246999027B3197955"

const BORROW_TOKEN = BUSD

const SWAP_TOKEN0 =USDC 
const SWAP_TOKEN1 =OPEN 

const v3Fee = 500;

describe("BinanceFlashloanPancakeSwapV3", function() {
  async function create_whale() {
    const provider = ethers.provider;
    console.log(provider)

    const signer= (await ethers.getSigners())[0]

      const tx = await signer.sendTransaction({
        to: WHALE_ADDR,
        value: ethers.utils.parseUnits("10", 'ether'),
      });

    const whaleBalance = await provider.getBalance(WHALE_ADDR);
    console.log("INITIALLY BALANCE: ", whaleBalance)

    expect(whaleBalance).not.eql("0");

    await network.provider.request({
      method: "hardhat_impersonateAccount", 
      params: [WHALE_ADDR]
    })

    const whaleWallet = ethers.provider.getSigner(WHALE_ADDR);
    expect(await whaleWallet.getBalance()).not.eql("0");
    console.log(await whaleWallet.getBalance());

    //Ensure BUSD balance
    const abi = [
      "function balanceOf(address _owner) view returns (uint256 balance)",
      "function name() view returns (string)"
    ];

    
    const contractWBNB = new ethers.Contract(SWAP_TOKEN0, abi, whaleWallet);
    const balanceSwapToken = await contractWBNB.balanceOf(WHALE_ADDR)
    console.log("BALANCE SWAP_TOKEN: ", balanceSwapToken , "SWAP_TOKNE")
    expect(balanceSwapToken).not.eql("0");
  
    return {whaleWallet}
  }

  describe("Deployment and Testing", function() {
    it("Deployes and performs arbitrage", async function() {

      const {whaleWallet} = await loadFixture(create_whale);
      console.log("WALLET CREATED: ", whaleWallet._address)

    //   //Deploys
      const FlashLoan = await ethers.getContractFactory("FlashLoan");
      let flashLoan = await FlashLoan.deploy(WBNB, CAKE, 500);
      await flashLoan.deployed()
      console.log("Flash loan deployed: \t", flashLoan.address);



      const abi = [
        "function transfer(address _to, uint256 _value) public returns (bool success)",
        "function balanceOf(address _owner) view returns (uint256 balance)"
      ];

      const amount = ethers.utils.parseUnits("1", 6);
      const tokenPath = [USDC, OPEN];
      const routing = [0, 1, 0];
      const feeV3 = 10000;


    const transferSwapTokenContract = new ethers.Contract(SWAP_TOKEN0, abi, whaleWallet);

    const swapTokenBalance = await transferSwapTokenContract.balanceOf(WHALE_ADDR)
    console.log(": ", swapTokenBalance)

    const tx = await transferSwapTokenContract.transfer(flashLoan.address, amount);
    await tx.wait();

    console.log("AMOUNT THRANSFERED: ", amount)

    const swapAmount = ethers.utils.parseUnits("1", 5)

      const txFlashloan = await flashLoan.swapWithPoolAddress(
        SWAP_TOKEN0,
        SWAP_TOKEN1,
        feeV3,
        // "0xc50169583459c95845c9d53b8f098142a153269f",
        "0xdceaf5d0e5e0db9596a47c0c4120654e80b1d706",
        swapAmount,
      )

      // const txFlashloan = await flashLoan.swap(
      //   SWAP_TOKEN0,
      //   SWAP_TOKEN1,
      //   feeV3,
      //   swapAmount
      // )

      this.timeout(120 * 1000)

      const txFlashloanReceipt = await txFlashloan.wait();
      console.log("TX STATUS: ", txFlashloanReceipt.status)
      expect(txFlashloanReceipt.status).to.eql(1);

    })
  })
})

