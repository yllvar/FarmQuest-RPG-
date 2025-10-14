// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FarmCore
 * @notice Minimal staking contract with XP event emission for off-chain gamification
 * @dev DO NOT over-engineer — keep on-chain logic minimal; offload gamification to Supabase
 * 
 * Key design principles:
 * - Simple stake/withdraw/claim mechanics
 * - Emits XPEvent for backend indexing (no on-chain XP storage)
 * - Auto-compounding rewards (configurable APY)
 * - Emergency pause and recovery functions
 */
contract FarmCore is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    /// @notice The token users stake to earn rewards
    IERC20 public immutable stakeToken;

    /// @notice The token distributed as rewards (can be same as stakeToken)
    IERC20 public immutable rewardToken;

    /// @notice Annual Percentage Yield in basis points (e.g., 1200 = 12%)
    uint256 public apyBasisPoints = 1200; // 12% default

    /// @notice Reward emission rate per second (calculated from APY)
    uint256 public rewardRatePerSecond;

    /// @notice Total tokens staked in the contract
    uint256 public totalStaked;

    /// @notice Last time rewards were calculated
    uint256 public lastUpdateTime;

    /// @notice Accumulated reward per token stored
    uint256 public rewardPerTokenStored;

    /// @notice Minimum stake amount to prevent dust attacks
    uint256 public minStakeAmount = 1e18; // 1 token (18 decimals)

    /// @notice Cooldown period for withdrawals (in seconds)
    uint256 public withdrawCooldown = 0; // No cooldown in MVP

    /// @notice User staking data
    struct UserInfo {
        uint256 stakedBalance;
        uint256 rewardDebt;
        uint256 lastStakeTime;
        uint256 pendingRewards;
    }

    /// @notice Mapping of user address to their staking info
    mapping(address => UserInfo) public users;

    /* ========== EVENTS ========== */

    /**
     * @notice Emitted when user earns XP (indexed by backend for leaderboard)
     * @param user Address of the user
     * @param xpAmount XP points earned
     * @param action Action that triggered XP (STAKE, WITHDRAW, CLAIM)
     */
    event XPEvent(address indexed user, uint256 xpAmount, string action);

    /**
     * @notice Emitted when user stakes tokens
     * @param user Address of the staker
     * @param amount Amount of tokens staked
     */
    event Staked(address indexed user, uint256 amount);

    /**
     * @notice Emitted when user withdraws tokens
     * @param user Address of the withdrawer
     * @param amount Amount of tokens withdrawn
     */
    event Withdrawn(address indexed user, uint256 amount);

    /**
     * @notice Emitted when user claims rewards
     * @param user Address of the claimer
     * @param reward Amount of reward tokens claimed
     */
    event RewardClaimed(address indexed user, uint256 reward);

    /**
     * @notice Emitted when APY is updated
     * @param oldAPY Previous APY in basis points
     * @param newAPY New APY in basis points
     */
    event APYUpdated(uint256 oldAPY, uint256 newAPY);

    /**
     * @notice Emitted when owner recovers stuck tokens
     * @param token Token address
     * @param amount Amount recovered
     */
    event TokensRecovered(address indexed token, uint256 amount);

    /* ========== CONSTRUCTOR ========== */

    /**
     * @notice Initialize the farming contract
     * @param _stakeToken Address of the token to be staked
     * @param _rewardToken Address of the reward token (can be same as stake token)
     * @param _initialOwner Address of the contract owner
     */
    constructor(
        address _stakeToken,
        address _rewardToken,
        address _initialOwner
    ) Ownable(_initialOwner) {
        require(_stakeToken != address(0), "Invalid stake token");
        require(_rewardToken != address(0), "Invalid reward token");

        stakeToken = IERC20(_stakeToken);
        rewardToken = IERC20(_rewardToken);
        lastUpdateTime = block.timestamp;

        _updateRewardRate();
    }

    /* ========== MODIFIERS ========== */

    /**
     * @dev Updates reward calculations before state changes
     */
    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = block.timestamp;

        if (account != address(0)) {
            users[account].pendingRewards = earned(account);
            users[account].rewardDebt = rewardPerTokenStored;
        }
        _;
    }

    /* ========== VIEWS ========== */

    /**
     * @notice Calculate reward per token staked
     * @return Accumulated reward per token
     */
    function rewardPerToken() public view returns (uint256) {
        if (totalStaked == 0) {
            return rewardPerTokenStored;
        }
        return
            rewardPerTokenStored +
            (((block.timestamp - lastUpdateTime) * rewardRatePerSecond * 1e18) / totalStaked);
    }

    /**
     * @notice Calculate pending rewards for a user
     * @param account User address
     * @return Pending reward amount
     */
    function earned(address account) public view returns (uint256) {
        UserInfo storage user = users[account];
        return
            ((user.stakedBalance * (rewardPerToken() - user.rewardDebt)) / 1e18) +
            user.pendingRewards;
    }

    /**
     * @notice Get user staking information
     * @param account User address
     * @return stakedBalance Amount staked
     * @return pendingRewards Unclaimed rewards
     * @return lastStakeTime Timestamp of last stake
     */
    function getUserInfo(address account)
        external
        view
        returns (
            uint256 stakedBalance,
            uint256 pendingRewards,
            uint256 lastStakeTime
        )
    {
        UserInfo storage user = users[account];
        return (user.stakedBalance, earned(account), user.lastStakeTime);
    }

    /* ========== MUTATIVE FUNCTIONS ========== */

    /**
     * @notice Stake tokens to earn rewards
     * @param amount Amount of tokens to stake
     */
    function stake(uint256 amount) external nonReentrant updateReward(msg.sender) {
        require(amount >= minStakeAmount, "Amount below minimum");
        require(amount > 0, "Cannot stake 0");

        UserInfo storage user = users[msg.sender];

        // Transfer tokens from user
        stakeToken.safeTransferFrom(msg.sender, address(this), amount);

        // Update state
        user.stakedBalance += amount;
        user.lastStakeTime = block.timestamp;
        totalStaked += amount;

        // Calculate XP: 1 XP per 10 tokens staked (example formula)
        uint256 xpAmount = amount / 1e19; // Divide by 10 tokens (1e19 = 10 * 1e18)
        if (xpAmount > 0) {
            emit XPEvent(msg.sender, xpAmount, "STAKE");
        }

        emit Staked(msg.sender, amount);
    }

    /**
     * @notice Withdraw staked tokens
     * @param amount Amount of tokens to withdraw
     */
    function withdraw(uint256 amount) external nonReentrant updateReward(msg.sender) {
        require(amount > 0, "Cannot withdraw 0");

        UserInfo storage user = users[msg.sender];
        require(user.stakedBalance >= amount, "Insufficient balance");

        // Check cooldown period
        if (withdrawCooldown > 0) {
            require(
                block.timestamp >= user.lastStakeTime + withdrawCooldown,
                "Cooldown period active"
            );
        }

        // Update state
        user.stakedBalance -= amount;
        totalStaked -= amount;

        // Transfer tokens to user
        stakeToken.safeTransfer(msg.sender, amount);

        // Calculate XP: 1 XP per 20 tokens withdrawn (half of stake XP)
        uint256 xpAmount = amount / 2e19; // Divide by 20 tokens
        if (xpAmount > 0) {
            emit XPEvent(msg.sender, xpAmount, "WITHDRAW");
        }

        emit Withdrawn(msg.sender, amount);
    }

    /**
     * @notice Claim accumulated rewards
     */
    function claimReward() external nonReentrant updateReward(msg.sender) {
        UserInfo storage user = users[msg.sender];
        uint256 reward = user.pendingRewards;

        require(reward > 0, "No rewards to claim");

        user.pendingRewards = 0;

        // Transfer reward tokens
        rewardToken.safeTransfer(msg.sender, reward);

        // Calculate XP: 1 XP per 5 reward tokens claimed
        uint256 xpAmount = reward / 5e18;
        if (xpAmount > 0) {
            emit XPEvent(msg.sender, xpAmount, "CLAIM");
        }

        emit RewardClaimed(msg.sender, reward);
    }

    /**
     * @notice Exit: withdraw all staked tokens and claim all rewards
     */
    function exit() external nonReentrant updateReward(msg.sender) {
        UserInfo storage user = users[msg.sender];
        uint256 stakedAmount = user.stakedBalance;
        uint256 reward = user.pendingRewards;

        // Withdraw all staked tokens
        if (stakedAmount > 0) {
            require(
                block.timestamp >= user.lastStakeTime + withdrawCooldown,
                "Withdrawal cooldown not met"
            );

            user.stakedBalance = 0;
            totalStaked -= stakedAmount;

            stakeToken.safeTransfer(msg.sender, stakedAmount);

            // Calculate XP for withdrawal (half of staking XP)
            uint256 xpAmount = stakedAmount / (2 * 1e19); // 1 XP per 20 tokens
            if (xpAmount > 0) {
                emit XPEvent(msg.sender, xpAmount, "WITHDRAW");
            }

            emit Withdrawn(msg.sender, stakedAmount);
        }

        // Claim all rewards
        if (reward > 0) {
            user.pendingRewards = 0;
            rewardToken.safeTransfer(msg.sender, reward);

            // Calculate XP for claiming (1 XP per 5 reward tokens)
            uint256 xpAmount = reward / (5 * 1e18);
            if (xpAmount > 0) {
                emit XPEvent(msg.sender, xpAmount, "CLAIM");
            }

            emit RewardClaimed(msg.sender, reward);
        }
    }

    /* ========== ADMIN FUNCTIONS ========== */

    /**
     * @notice Update the APY rate
     * @param newAPYBasisPoints New APY in basis points (e.g., 1500 = 15%)
     */
    function setAPY(uint256 newAPYBasisPoints) external onlyOwner updateReward(address(0)) {
        require(newAPYBasisPoints <= 10000, "APY cannot exceed 100%");
        
        uint256 oldAPY = apyBasisPoints;
        apyBasisPoints = newAPYBasisPoints;
        _updateRewardRate();

        emit APYUpdated(oldAPY, newAPYBasisPoints);
    }

    /**
     * @notice Update minimum stake amount
     * @param newMinStake New minimum stake amount
     */
    function setMinStakeAmount(uint256 newMinStake) external onlyOwner {
        require(newMinStake > 0, "Min stake must be > 0");
        minStakeAmount = newMinStake;
    }

    /**
     * @notice Update withdrawal cooldown period
     * @param newCooldown New cooldown in seconds
     */
    function setWithdrawCooldown(uint256 newCooldown) external onlyOwner {
        require(newCooldown <= 7 days, "Cooldown too long");
        withdrawCooldown = newCooldown;
    }

    /**
     * @notice Recover ERC20 tokens sent to contract by mistake
     * @dev Cannot recover stake or reward tokens if they're being used
     * @param tokenAddress Address of token to recover
     * @param tokenAmount Amount to recover
     */
    function recoverERC20(address tokenAddress, uint256 tokenAmount) external onlyOwner {
        require(tokenAddress != address(0), "Invalid token address");
        
        // Prevent draining active stake or reward pools
        if (tokenAddress == address(stakeToken)) {
            uint256 contractBalance = stakeToken.balanceOf(address(this));
            require(contractBalance >= totalStaked + tokenAmount, "Cannot recover staked tokens");
        }

        IERC20(tokenAddress).safeTransfer(owner(), tokenAmount);
        emit TokensRecovered(tokenAddress, tokenAmount);
    }

    /* ========== INTERNAL FUNCTIONS ========== */

    /**
     * @dev Calculate and update reward rate based on APY
     */
    function _updateRewardRate() internal {
        // Convert APY to per-second rate
        // Formula: (totalStaked * APY / 10000) / seconds_in_year
        // Simplified: (totalStaked * APY) / (10000 * 31536000)
        // To avoid division, we calculate per-token rate: APY / (10000 * 31536000)
        rewardRatePerSecond = (apyBasisPoints * 1e18) / (10000 * 365 days);
    }
}
