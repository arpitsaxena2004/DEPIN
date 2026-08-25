const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Escrow Contract", function () {
  let Escrow, escrow;
  let MockERC20, token;
  let owner, client, worker, worker2, stranger;

  const INITIAL_SUPPLY = ethers.parseEther("10000");
  const JOB_REWARD = ethers.parseEther("100");
  const INPUT_HASH = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
  const RESULT_HASH = "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG";
  const DURATION = 3600; // 1 hour

  beforeEach(async function () {
    [owner, client, worker, worker2, stranger] = await ethers.getSigners();

    MockERC20 = await ethers.getContractFactory("MockERC20");
    token = await MockERC20.deploy("Test Token", "TEST");

    Escrow = await ethers.getContractFactory("Escrow");
    escrow = await Escrow.deploy();

    // Mint tokens to client and approve escrow contract
    await token.mint(client.address, INITIAL_SUPPLY);
    await token.connect(client).approve(await escrow.getAddress(), INITIAL_SUPPLY);
  });

  describe("Job Creation", function () {
    it("should successfully create a job with locked tokens for open worker market", async function () {
      const tx = await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress);

      const receipt = await tx.wait();

      // Verify token balance locked in escrow
      expect(await token.balanceOf(await escrow.getAddress())).to.equal(JOB_REWARD);
      expect(await token.balanceOf(client.address)).to.equal(INITIAL_SUPPLY - JOB_REWARD);

      expect(await escrow.jobCount()).to.equal(1);

      const job = await escrow.getJob(1);
      expect(job.id).to.equal(1);
      expect(job.client).to.equal(client.address);
      expect(job.worker).to.equal(ethers.ZeroAddress);
      expect(job.token).to.equal(await token.getAddress());
      expect(job.reward).to.equal(JOB_REWARD);
      expect(job.inputIpfsHash).to.equal(INPUT_HASH);
      expect(job.status).to.equal(0); // Created
    });

    it("should emit JobCreated event with correct parameters", async function () {
      const latestBlock = await time.latest();
      const expectedTimeout = latestBlock + 1 + DURATION;

      await expect(
        escrow
          .connect(client)
          .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, worker.address)
      )
        .to.emit(escrow, "JobCreated")
        .withArgs(
          1,
          client.address,
          worker.address,
          await token.getAddress(),
          JOB_REWARD,
          INPUT_HASH,
          expectedTimeout
        );
    });

    it("should revert if token address is zero", async function () {
      await expect(
        escrow
          .connect(client)
          .createJob(ethers.ZeroAddress, JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(escrow, "InvalidToken");
    });

    it("should revert if amount is zero", async function () {
      await expect(
        escrow
          .connect(client)
          .createJob(await token.getAddress(), 0, INPUT_HASH, DURATION, ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(escrow, "InvalidAmount");
    });

    it("should revert if IPFS hash is empty", async function () {
      await expect(
        escrow
          .connect(client)
          .createJob(await token.getAddress(), JOB_REWARD, "", DURATION, ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(escrow, "EmptyIpfsHash");
    });

    it("should revert if duration is zero", async function () {
      await expect(
        escrow
          .connect(client)
          .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, 0, ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(escrow, "InvalidDuration");
    });

    it("should revert if client has insufficient allowance", async function () {
      await token.connect(client).approve(await escrow.getAddress(), 0);
      await expect(
        escrow
          .connect(client)
          .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress)
      ).to.be.reverted;
    });
  });

  describe("Job Claiming", function () {
    beforeEach(async function () {
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress);
    });

    it("should allow any worker to claim an open job", async function () {
      await expect(escrow.connect(worker).claimJob(1))
        .to.emit(escrow, "JobClaimed")
        .withArgs(1, worker.address);

      const job = await escrow.getJob(1);
      expect(job.worker).to.equal(worker.address);
      expect(job.status).to.equal(1); // Claimed
    });

    it("should allow designated worker to claim job", async function () {
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, worker.address);

      await expect(escrow.connect(worker).claimJob(2))
        .to.emit(escrow, "JobClaimed")
        .withArgs(2, worker.address);
    });

    it("should revert if non-designated worker tries to claim designated job", async function () {
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, worker.address);

      await expect(escrow.connect(worker2).claimJob(2)).to.be.revertedWithCustomError(
        escrow,
        "UnauthorizedWorker"
      );
    });

    it("should revert if job is already claimed", async function () {
      await escrow.connect(worker).claimJob(1);
      await expect(escrow.connect(worker2).claimJob(1)).to.be.revertedWithCustomError(
        escrow,
        "InvalidJobStatus"
      );
    });

    it("should revert if claiming a non-existent job", async function () {
      await expect(escrow.connect(worker).claimJob(999)).to.be.revertedWithCustomError(
        escrow,
        "JobNotFound"
      );
    });

    it("should revert if job has expired", async function () {
      await time.increase(DURATION + 1);
      await expect(escrow.connect(worker).claimJob(1)).to.be.revertedWithCustomError(
        escrow,
        "JobExpired"
      );
    });
  });

  describe("Submitting Result & Payout", function () {
    beforeEach(async function () {
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress);
      await escrow.connect(worker).claimJob(1);
    });

    it("should allow assigned worker to submit result and receive payout", async function () {
      const initialWorkerBal = await token.balanceOf(worker.address);

      await expect(escrow.connect(worker).submitResult(1, RESULT_HASH))
        .to.emit(escrow, "JobCompleted")
        .withArgs(1, worker.address, RESULT_HASH, JOB_REWARD);

      const job = await escrow.getJob(1);
      expect(job.status).to.equal(2); // Completed
      expect(job.resultIpfsHash).to.equal(RESULT_HASH);

      const finalWorkerBal = await token.balanceOf(worker.address);
      expect(finalWorkerBal - initialWorkerBal).to.equal(JOB_REWARD);
      expect(await token.balanceOf(await escrow.getAddress())).to.equal(0);
    });

    it("should revert if caller is not the assigned worker", async function () {
      await expect(
        escrow.connect(stranger).submitResult(1, RESULT_HASH)
      ).to.be.revertedWithCustomError(escrow, "UnauthorizedWorker");
    });

    it("should revert if result IPFS hash is empty", async function () {
      await expect(escrow.connect(worker).submitResult(1, "")).to.be.revertedWithCustomError(
        escrow,
        "EmptyIpfsHash"
      );
    });

    it("should revert if job is not in Claimed status", async function () {
      // Create fresh unclaimed job
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress);

      await expect(escrow.connect(worker).submitResult(2, RESULT_HASH)).to.be.revertedWithCustomError(
        escrow,
        "InvalidJobStatus"
      );
    });

    it("should revert if job is already completed", async function () {
      await escrow.connect(worker).submitResult(1, RESULT_HASH);

      await expect(escrow.connect(worker).submitResult(1, RESULT_HASH)).to.be.revertedWithCustomError(
        escrow,
        "InvalidJobStatus"
      );
    });
  });

  describe("Client Refund", function () {
    beforeEach(async function () {
      await escrow
        .connect(client)
        .createJob(await token.getAddress(), JOB_REWARD, INPUT_HASH, DURATION, ethers.ZeroAddress);
    });

    it("should allow client to claim refund after timeout", async function () {
      await time.increase(DURATION + 1);

      const initialClientBal = await token.balanceOf(client.address);

      await expect(escrow.connect(client).claimRefund(1))
        .to.emit(escrow, "JobRefunded")
        .withArgs(1, client.address, JOB_REWARD);

      const job = await escrow.getJob(1);
      expect(job.status).to.equal(3); // Refunded

      const finalClientBal = await token.balanceOf(client.address);
      expect(finalClientBal - initialClientBal).to.equal(JOB_REWARD);
    });

    it("should allow refund for claimed job if timeout passes without completion", async function () {
      await escrow.connect(worker).claimJob(1);

      await time.increase(DURATION + 1);

      await expect(escrow.connect(client).claimRefund(1))
        .to.emit(escrow, "JobRefunded")
        .withArgs(1, client.address, JOB_REWARD);
    });

    it("should revert if refund is attempted before timeout", async function () {
      await expect(escrow.connect(client).claimRefund(1)).to.be.revertedWithCustomError(
        escrow,
        "TimeoutNotExpired"
      );
    });

    it("should revert if caller is not the client", async function () {
      await time.increase(DURATION + 1);
      await expect(escrow.connect(stranger).claimRefund(1)).to.be.revertedWithCustomError(
        escrow,
        "UnauthorizedClient"
      );
    });

    it("should revert if job is already completed", async function () {
      await escrow.connect(worker).claimJob(1);
      await escrow.connect(worker).submitResult(1, RESULT_HASH);

      await time.increase(DURATION + 1);

      await expect(escrow.connect(client).claimRefund(1)).to.be.revertedWithCustomError(
        escrow,
        "InvalidJobStatus"
      );
    });
  });
});
