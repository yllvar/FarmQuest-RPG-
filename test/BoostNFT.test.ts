import { expect } from "chai";
import { ethers } from "hardhat";
import { BoostNFT } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("BoostNFT", function () {
  let boostNFT: BoostNFT;
  let owner: HardhatEthersSigner;
  let minter: HardhatEthersSigner;
  let user1: HardhatEthersSigner;
  let user2: HardhatEthersSigner;

  const MINTER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("MINTER_ROLE"));
  const DEFAULT_ADMIN_ROLE = ethers.ZeroHash;

  beforeEach(async function () {
    [owner, minter, user1, user2] = await ethers.getSigners();

    const BoostNFTFactory = await ethers.getContractFactory("BoostNFT");
    boostNFT = await BoostNFTFactory.deploy(owner.address, minter.address);
  });

  describe("Deployment", function () {
    it("Should set correct name and symbol", async function () {
      expect(await boostNFT.name()).to.equal("Farm Boost NFT");
      expect(await boostNFT.symbol()).to.equal("FBNFT");
    });

    it("Should grant admin role to owner", async function () {
      expect(await boostNFT.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
    });

    it("Should grant minter role to minter", async function () {
      expect(await boostNFT.hasRole(MINTER_ROLE, minter.address)).to.be.true;
    });

    it("Should initialize rarity limits", async function () {
      expect(await boostNFT.rarityMaxMultiplier("Common")).to.equal(110);
      expect(await boostNFT.rarityMaxMultiplier("Rare")).to.equal(130);
      expect(await boostNFT.rarityMaxMultiplier("Epic")).to.equal(150);
      expect(await boostNFT.rarityMaxMultiplier("Legendary")).to.equal(200);
    });
  });

  describe("Minting", function () {
    it("Should allow minter to mint NFT", async function () {
      await boostNFT.connect(minter).mint(user1.address, "Common", 110, "ipfs://QmTest123");

      expect(await boostNFT.balanceOf(user1.address)).to.equal(1);
      expect(await boostNFT.ownerOf(1)).to.equal(user1.address);
    });

    it("Should emit BoostNFTMinted event", async function () {
      await expect(boostNFT.connect(minter).mint(user1.address, "Rare", 120, "ipfs://QmTest"))
        .to.emit(boostNFT, "BoostNFTMinted")
        .withArgs(1, user1.address, "Rare", 120);
    });

    it("Should emit XPEvent with correct amount", async function () {
      await expect(boostNFT.connect(minter).mint(user1.address, "Legendary", 200, "ipfs://QmTest"))
        .to.emit(boostNFT, "XPEvent")
        .withArgs(user1.address, 500, "NFT_MINT");
    });

    it("Should store boost info correctly", async function () {
      await boostNFT.connect(minter).mint(user1.address, "Epic", 150, "ipfs://QmTest");

      const [multiplier, rarity, mintedAt] = await boostNFT.getBoostInfo(1);
      expect(multiplier).to.equal(150);
      expect(rarity).to.equal("Epic");
      expect(mintedAt).to.be.gt(0);
    });

    it("Should set token URI correctly", async function () {
      const uri = "ipfs://QmTestMetadata";
      await boostNFT.connect(minter).mint(user1.address, "Common", 105, uri);

      expect(await boostNFT.tokenURI(1)).to.equal(uri);
    });

    it("Should increment token IDs", async function () {
      await boostNFT.connect(minter).mint(user1.address, "Common", 105, "ipfs://1");
      await boostNFT.connect(minter).mint(user2.address, "Rare", 120, "ipfs://2");

      expect(await boostNFT.totalSupply()).to.equal(2);
    });

    it("Should reject minting to zero address", async function () {
      await expect(
        boostNFT.connect(minter).mint(ethers.ZeroAddress, "Common", 110, "ipfs://test")
      ).to.be.revertedWith("Cannot mint to zero address");
    });

    it("Should reject empty rarity", async function () {
      await expect(
        boostNFT.connect(minter).mint(user1.address, "", 110, "ipfs://test")
      ).to.be.revertedWith("Rarity cannot be empty");
    });

    it("Should reject multiplier below 100", async function () {
      await expect(
        boostNFT.connect(minter).mint(user1.address, "Common", 99, "ipfs://test")
      ).to.be.revertedWith("Multiplier must be >= 100 (1.0x)");
    });

    it("Should reject multiplier above 300", async function () {
      await expect(
        boostNFT.connect(minter).mint(user1.address, "Common", 301, "ipfs://test")
      ).to.be.revertedWith("Multiplier cannot exceed 300 (3.0x)");
    });

    it("Should reject invalid rarity tier", async function () {
      await expect(
        boostNFT.connect(minter).mint(user1.address, "Invalid", 110, "ipfs://test")
      ).to.be.revertedWith("Invalid rarity tier");
    });

    it("Should reject multiplier exceeding rarity limit", async function () {
      await expect(
        boostNFT.connect(minter).mint(user1.address, "Common", 120, "ipfs://test")
      ).to.be.revertedWith("Multiplier exceeds rarity limit");
    });

    it("Should reject non-minter", async function () {
      await expect(
        boostNFT.connect(user1).mint(user1.address, "Common", 110, "ipfs://test")
      ).to.be.revertedWithCustomError(boostNFT, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Burning", function () {
    beforeEach(async function () {
      await boostNFT.connect(minter).mint(user1.address, "Common", 110, "ipfs://test");
    });

    it("Should allow owner to burn their NFT", async function () {
      await boostNFT.connect(user1).burn(1);
      expect(await boostNFT.balanceOf(user1.address)).to.equal(0);
    });

    it("Should reject non-owner burn", async function () {
      await expect(boostNFT.connect(user2).burn(1)).to.be.revertedWith("Not the token owner");
    });

    it("Should delete boost info on burn", async function () {
      await boostNFT.connect(user1).burn(1);
      await expect(boostNFT.getBoostInfo(1)).to.be.revertedWith("Token does not exist");
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await boostNFT.connect(minter).mint(user1.address, "Common", 105, "ipfs://1");
      await boostNFT.connect(minter).mint(user1.address, "Rare", 125, "ipfs://2");
      await boostNFT.connect(minter).mint(user2.address, "Epic", 145, "ipfs://3");
    });

    it("Should return tokens of owner", async function () {
      const tokens = await boostNFT.tokensOfOwner(user1.address);
      expect(tokens.length).to.equal(2);
      expect(tokens[0]).to.equal(1);
      expect(tokens[1]).to.equal(2);
    });

    it("Should return empty array for non-owner", async function () {
      const [, , , noTokensUser] = await ethers.getSigners();
      const tokens = await boostNFT.tokensOfOwner(noTokensUser.address);
      expect(tokens.length).to.equal(0);
    });

    it("Should return correct total supply", async function () {
      expect(await boostNFT.totalSupply()).to.equal(3);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow admin to update rarity limits", async function () {
      await boostNFT.connect(owner).setRarityLimit("Mythic", 250);
      expect(await boostNFT.rarityMaxMultiplier("Mythic")).to.equal(250);
    });

    it("Should emit RarityLimitUpdated event", async function () {
      await expect(boostNFT.connect(owner).setRarityLimit("Ultra", 280))
        .to.emit(boostNFT, "RarityLimitUpdated")
        .withArgs("Ultra", 280);
    });

    it("Should allow admin to grant minter role", async function () {
      await boostNFT.connect(owner).grantMinterRole(user1.address);
      expect(await boostNFT.hasRole(MINTER_ROLE, user1.address)).to.be.true;
    });

    it("Should allow admin to revoke minter role", async function () {
      await boostNFT.connect(owner).revokeMinterRole(minter.address);
      expect(await boostNFT.hasRole(MINTER_ROLE, minter.address)).to.be.false;
    });

    it("Should reject non-admin role changes", async function () {
      await expect(
        boostNFT.connect(user1).grantMinterRole(user2.address)
      ).to.be.revertedWithCustomError(boostNFT, "AccessControlUnauthorizedAccount");
    });
  });
});
