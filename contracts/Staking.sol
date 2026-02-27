// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract Staking is ReentrancyGuard, Ownable {

    IERC20 public immutable stakingToken;

    uint256 public rewardRate; // tokens per second
    uint256 public lastUpdateTime;
    uint256 public accRewardPerShare; // scaled by 1e12
    uint256 public totalStaked;

    uint256 private constant PRECISION = 1e12;

    struct UserInfo {
        uint256 amount;
        uint256 rewardDebt;
    }

    mapping(address => UserInfo) public users;

    event Staked(address indexed user, uint256 amount);
    event Claimed(address indexed user, uint256 reward);
    event Withdrawn(address indexed user, uint256 amount);

    constructor(
        address _stakingToken,
        uint256 _rewardRate
    ) {
        stakingToken = IERC20(_stakingToken);
        rewardRate = _rewardRate;
        lastUpdateTime = block.timestamp;
    }

    function updatePool() public {
        if (block.timestamp <= lastUpdateTime) return;

        if (totalStaked == 0) {
            lastUpdateTime = block.timestamp;
            return;
        }

        uint256 timeElapsed = block.timestamp - lastUpdateTime;
        uint256 reward = timeElapsed * rewardRate;

        accRewardPerShare += (reward * PRECISION) / totalStaked;
        lastUpdateTime = block.timestamp;
    }

    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");

        updatePool();

        UserInfo storage user = users[msg.sender];

        if (user.amount > 0) {
            uint256 pending = pendingReward(msg.sender);
            if (pending > 0) {
                _safeTransfer(msg.sender, pending);
                emit Claimed(msg.sender, pending);
            }
        }

        stakingToken.transferFrom(msg.sender, address(this), amount);

        user.amount += amount;
        totalStaked += amount;

        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;

        emit Staked(msg.sender, amount);
    }

    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0, "Zero amount");

        updatePool();

        UserInfo storage user = users[msg.sender];
        require(user.amount >= amount, "Insufficient balance");

        uint256 pending = pendingReward(msg.sender);
        if (pending > 0) {
            _safeTransfer(msg.sender, pending);
            emit Claimed(msg.sender, pending);
        }

        user.amount -= amount;
        totalStaked -= amount;

        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;

        stakingToken.transfer(msg.sender, amount);

        emit Withdrawn(msg.sender, amount);
    }

    function claim() external nonReentrant {
        updatePool();

        UserInfo storage user = users[msg.sender];

        uint256 pending = pendingReward(msg.sender);
        require(pending > 0, "No rewards");

        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;

        _safeTransfer(msg.sender, pending);

        emit Claimed(msg.sender, pending);
    }

    function pendingReward(address _user) public view returns (uint256) {
        UserInfo storage user = users[_user];

        uint256 tempAcc = accRewardPerShare;

        if (block.timestamp > lastUpdateTime && totalStaked != 0) {
            uint256 timeElapsed = block.timestamp - lastUpdateTime;
            uint256 reward = timeElapsed * rewardRate;
            tempAcc += (reward * PRECISION) / totalStaked;
        }

        return ((user.amount * tempAcc) / PRECISION) - user.rewardDebt;
    }

    function setRewardRate(uint256 _newRate) external onlyOwner {
        updatePool();
        rewardRate = _newRate;
    }

    function _safeTransfer(address to, uint256 amount) internal {
        uint256 bal = stakingToken.balanceOf(address(this));
        if (amount > bal) {
            stakingToken.transfer(to, bal);
        } else {
            stakingToken.transfer(to, amount);
        }
    }
}