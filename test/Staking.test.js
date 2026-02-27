const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Staking", function () {

  let token;
  let staking;
  let owner;
  let user1;
  let user2;

  const REWARD_RATE = ethers.parseEther("1");

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const ERC20Mock = await ethers.getContractFactory("ERC20Mock");
    token = await ERC20Mock.deploy(
      "Mock",
      "MCK",
      owner.address,
      ethers.parseEther("1000000")
    );

    const Staking = await ethers.getContractFactory("Staking");
    staking = await Staking.deploy(token.target, REWARD_RATE);

    await token.transfer(staking.target, ethers.parseEther("100000"));
    await token.transfer(user1.address, ethers.parseEther("1000"));
    await token.transfer(user2.address, ethers.parseEther("1000"));
  });

  it("Successful staking", async function () {
    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await staking.connect(user1).stake(ethers.parseEther("100"));

    const user = await staking.users(user1.address);
    expect(user.amount).to.equal(ethers.parseEther("100"));
  });

  it("Reward accrues correctly over time", async function () {
    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await staking.connect(user1).stake(ethers.parseEther("100"));

    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    const pending = await staking.pendingReward(user1.address);
    expect(pending).to.equal(ethers.parseEther("10"));
  });

  it("Claim rewards updates rewardDebt correctly", async function () {
    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await staking.connect(user1).stake(ethers.parseEther("100"));

    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    await staking.connect(user1).claim();

    const pendingAfter = await staking.pendingReward(user1.address);
    expect(pendingAfter).to.equal(0n);
  });

  it("Multiple users split rewards proportionally", async function () {

    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await token.connect(user2).approve(staking.target, ethers.parseEther("100"));

    // Disable automine to batch transactions
    await ethers.provider.send("evm_setAutomine", [false]);

    await staking.connect(user1).stake(ethers.parseEther("100"));
    await staking.connect(user2).stake(ethers.parseEther("100"));

    // Mine single block so both stakes share same timestamp
    await ethers.provider.send("evm_mine");

    // Re-enable automine
    await ethers.provider.send("evm_setAutomine", [true]);

    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    const p1 = await staking.pendingReward(user1.address);
    const p2 = await staking.pendingReward(user2.address);

    expect(p1).to.equal(ethers.parseEther("5"));
    expect(p2).to.equal(ethers.parseEther("5"));
  });

  it("Withdraw returns staked tokens", async function () {
    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await staking.connect(user1).stake(ethers.parseEther("100"));

    await staking.connect(user1).withdraw(ethers.parseEther("100"));

    const user = await staking.users(user1.address);
    expect(user.amount).to.equal(0n);
  });

  it("Prevents zero staking", async function () {
    await expect(
      staking.connect(user1).stake(0)
    ).to.be.revertedWith("Zero amount");
  });

  it("Prevents zero withdraw", async function () {
    await expect(
      staking.connect(user1).withdraw(0)
    ).to.be.revertedWith("Zero amount");
  });

  it("Prevents withdrawing more than staked", async function () {
    await token.connect(user1).approve(staking.target, ethers.parseEther("50"));
    await staking.connect(user1).stake(ethers.parseEther("50"));

    await expect(
      staking.connect(user1).withdraw(ethers.parseEther("100"))
    ).to.be.revertedWith("Insufficient balance");
  });

  it("Claim resets pending rewards", async function () {

    await token.connect(user1).approve(staking.target, ethers.parseEther("100"));
    await staking.connect(user1).stake(ethers.parseEther("100"));

    await ethers.provider.send("evm_increaseTime", [10]);
    await ethers.provider.send("evm_mine");

    await staking.connect(user1).claim();

    const pendingAfter = await staking.pendingReward(user1.address);

    expect(pendingAfter).to.equal(0n);
  });

  it("Owner can update reward rate", async function () {
    await staking.connect(owner).setRewardRate(ethers.parseEther("2"));
    expect(await staking.rewardRate()).to.equal(ethers.parseEther("2"));
  });

});