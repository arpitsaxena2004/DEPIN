const { ethers, network } = require("hardhat");

async function main() {
  console.log(`\n==================================================`);
  console.log(`Deploying DePIN Compute Share Escrow Contract`);
  console.log(`Network: ${network.name} (Chain ID: ${network.config.chainId})`);
  console.log(`==================================================\n`);

  const [deployer] = await ethers.getSigners();
  console.log(`Deployer address: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Deployer balance: ${ethers.formatEther(balance)} ETH/MATIC`);

  // Deploy Escrow Contract
  console.log(`\nDeploying Escrow contract...`);
  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();
  const escrowAddress = await escrow.getAddress();
  console.log(`\n✅ Escrow contract successfully deployed to: ${escrowAddress}`);

  // Deploy Mock ERC-20 Token
  console.log(`\nDeploying Mock ERC-20 Token (DEPIN)...`);
  const MockToken = await ethers.getContractFactory("MockERC20");
  const token = await MockToken.deploy("DePIN Compute Token", "DEPIN");
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`✅ Mock Token successfully deployed to:  ${tokenAddress}`);

  console.log(`\n--- Deployment Details ---`);
  console.log(`Escrow Address: ${escrowAddress}`);
  console.log(`Token Address:  ${tokenAddress}`);
  console.log(`Network:        ${network.name}`);
  console.log(`Deployer:       ${deployer.address}`);
  console.log(`--------------------------\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
