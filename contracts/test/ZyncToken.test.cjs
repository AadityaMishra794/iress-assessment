const { expect } = require("chai");
const hre = require("hardhat");

describe("ZyncToken", function () {
  it("mints ZYNC for ETH at the public price", async function () {
    const [, buyer] = await hre.ethers.getSigners();
    const price = hre.ethers.parseEther("0.001");
    const Z = await hre.ethers.getContractFactory("ZyncToken");
    const token = await Z.deploy(price);
    await token.waitForDeployment();

    const tx = await token.connect(buyer).mintWithEth({ value: price });
    await tx.wait();

    const bal = await token.balanceOf(buyer.address);
    expect(bal).to.equal(hre.ethers.parseEther("1"));

    expect(await hre.ethers.provider.getBalance(await token.getAddress())).to.equal(price);
  });
  it("burns own tokens and emits Burned", async function () {
    const [, buyer] = await hre.ethers.getSigners();
    const price = hre.ethers.parseEther("0.001");
    const Z = await hre.ethers.getContractFactory("ZyncToken");
    const token = await Z.deploy(price);
    await token.waitForDeployment();

    await (await token.connect(buyer).mintWithEth({ value: price })).wait();

    await expect(token.connect(buyer).burn(hre.ethers.parseEther("0.4")))
      .to.emit(token, "Burned")
      .withArgs(buyer.address, hre.ethers.parseEther("0.4"));

    expect(await token.balanceOf(buyer.address)).to.equal(hre.ethers.parseEther("0.6"));
  });

  it("reverts burn with insufficient balance", async function () {
    const [, buyer] = await hre.ethers.getSigners();
    const price = hre.ethers.parseEther("0.001");
    const Z = await hre.ethers.getContractFactory("ZyncToken");
    const token = await Z.deploy(price);
    await token.waitForDeployment();

    await expect(token.connect(buyer).burn(hre.ethers.parseEther("1")))
      .to.be.revertedWithCustomError(token, "ERC20InsufficientBalance");
  });

  it("burnFrom respects allowance", async function () {
    const [, owner, spender] = await hre.ethers.getSigners();
    const price = hre.ethers.parseEther("0.001");
    const Z = await hre.ethers.getContractFactory("ZyncToken");
    const token = await Z.deploy(price);
    await token.waitForDeployment();

    await (await token.connect(owner).mintWithEth({ value: price })).wait();

    await expect(token.connect(spender).burnFrom(owner.address, hre.ethers.parseEther("0.5")))
      .to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");

    await (await token.connect(owner).approve(spender.address, hre.ethers.parseEther("0.5"))).wait();

    await expect(token.connect(spender).burnFrom(owner.address, hre.ethers.parseEther("0.5")))
      .to.emit(token, "Burned")
      .withArgs(owner.address, hre.ethers.parseEther("0.5"));

    expect(await token.balanceOf(owner.address)).to.equal(hre.ethers.parseEther("0.5"));
  });
});
