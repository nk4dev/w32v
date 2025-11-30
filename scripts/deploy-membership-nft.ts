import { viem } from "hardhat";

async function main() {
  console.log("Deploying MembershipNFT contract...");

  const membershipNFT = await viem.deployContract("MembershipNFT");

  console.log("MembershipNFT deployed to:", membershipNFT.address);
  console.log("\nSave this address to your .env file:");
  console.log(`NEXT_PUBLIC_MEMBERSHIP_NFT_ADDRESS=${membershipNFT.address}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
