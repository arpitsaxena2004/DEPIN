// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title DePIN Compute Share Escrow Contract
 * @notice Manages locked funds for compute tasks, allowing clients to post jobs,
 * workers to claim and submit execution results for payout, and clients to refund if timed out.
 */
contract Escrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum JobStatus {
        Created,
        Claimed,
        Completed,
        Refunded
    }

    struct Job {
        uint256 id;
        address client;
        address worker;
        IERC20 token;
        uint256 reward;
        string inputIpfsHash;
        string resultIpfsHash;
        uint256 timeout;
        JobStatus status;
    }

    uint256 public jobCount;
    mapping(uint256 => Job) public jobs;

    // Events
    event JobCreated(
        uint256 indexed jobId,
        address indexed client,
        address indexed designatedWorker,
        address token,
        uint256 reward,
        string inputIpfsHash,
        uint256 timeout
    );
    event JobClaimed(uint256 indexed jobId, address indexed worker);
    event JobCompleted(
        uint256 indexed jobId,
        address indexed worker,
        string resultIpfsHash,
        uint256 reward
    );
    event JobRefunded(uint256 indexed jobId, address indexed client, uint256 amount);

    // Custom Errors
    error InvalidAmount();
    error InvalidToken();
    error EmptyIpfsHash();
    error InvalidDuration();
    error JobNotFound();
    error InvalidJobStatus();
    error UnauthorizedWorker();
    error UnauthorizedClient();
    error TimeoutNotExpired();
    error JobExpired();

    /**
     * @notice Create a new compute job and lock ERC-20 token rewards in escrow.
     * @param token Address of the ERC-20 payment token.
     * @param amount Reward amount to lock.
     * @param inputIpfsHash IPFS hash referencing task inputs/parameters.
     * @param durationSec Duration in seconds until task timeout.
     * @param designatedWorker Specific worker address allowed to claim (or address(0) for open market).
     * @return jobId Unique identifier for the created job.
     */
    function createJob(
        address token,
        uint256 amount,
        string calldata inputIpfsHash,
        uint256 durationSec,
        address designatedWorker
    ) external returns (uint256 jobId) {
        if (token == address(0)) revert InvalidToken();
        if (amount == 0) revert InvalidAmount();
        if (bytes(inputIpfsHash).length == 0) revert EmptyIpfsHash();
        if (durationSec == 0) revert InvalidDuration();

        jobCount++;
        jobId = jobCount;

        uint256 timeoutTimestamp = block.timestamp + durationSec;

        jobs[jobId] = Job({
            id: jobId,
            client: msg.sender,
            worker: designatedWorker,
            token: IERC20(token),
            reward: amount,
            inputIpfsHash: inputIpfsHash,
            resultIpfsHash: "",
            timeout: timeoutTimestamp,
            status: JobStatus.Created
        });

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        emit JobCreated(
            jobId,
            msg.sender,
            designatedWorker,
            token,
            amount,
            inputIpfsHash,
            timeoutTimestamp
        );
    }

    /**
     * @notice Claim a job by a worker node.
     * @param jobId The ID of the job to claim.
     */
    function claimJob(uint256 jobId) external nonReentrant {
        Job storage job = jobs[jobId];
        if (job.id == 0) revert JobNotFound();
        if (job.status != JobStatus.Created) revert InvalidJobStatus();
        if (block.timestamp >= job.timeout) revert JobExpired();
        if (job.worker != address(0) && job.worker != msg.sender) revert UnauthorizedWorker();

        job.worker = msg.sender;
        job.status = JobStatus.Claimed;

        emit JobClaimed(jobId, msg.sender);
    }

    /**
     * @notice Submit execution results and claim locked funds.
     * @param jobId The ID of the job being completed.
     * @param resultIpfsHash IPFS hash referencing computed output data.
     */
    function submitResult(uint256 jobId, string calldata resultIpfsHash) external nonReentrant {
        Job storage job = jobs[jobId];
        if (job.id == 0) revert JobNotFound();
        if (bytes(resultIpfsHash).length == 0) revert EmptyIpfsHash();
        if (job.status != JobStatus.Claimed) revert InvalidJobStatus();
        if (msg.sender != job.worker) revert UnauthorizedWorker();

        job.resultIpfsHash = resultIpfsHash;
        job.status = JobStatus.Completed;

        job.token.safeTransfer(job.worker, job.reward);

        emit JobCompleted(jobId, job.worker, resultIpfsHash, job.reward);
    }

    /**
     * @notice Client claims refund if job is not completed before timeout.
     * @param jobId The ID of the job to refund.
     */
    function claimRefund(uint256 jobId) external nonReentrant {
        Job storage job = jobs[jobId];
        if (job.id == 0) revert JobNotFound();
        if (msg.sender != job.client) revert UnauthorizedClient();
        if (job.status != JobStatus.Created && job.status != JobStatus.Claimed) revert InvalidJobStatus();
        if (block.timestamp < job.timeout) revert TimeoutNotExpired();

        job.status = JobStatus.Refunded;

        job.token.safeTransfer(job.client, job.reward);

        emit JobRefunded(jobId, job.client, job.reward);
    }

    /**
     * @notice View detailed information for a specific job.
     * @param jobId The ID of the job.
     */
    function getJob(uint256 jobId) external view returns (Job memory) {
        Job memory job = jobs[jobId];
        if (job.id == 0) revert JobNotFound();
        return job;
    }
}
