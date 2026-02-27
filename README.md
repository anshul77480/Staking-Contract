# Basic ERC20 Staking Contract

## Overview

This project implements a secure and gas-efficient ERC20 staking smart contract where:

- Users can stake ERC20 tokens
- Rewards are distributed per second
- Users can claim accumulated rewards
- Rewards cannot be double-claimed
- The contract follows secure state-update practices

The reward accounting mechanism is based on the industry-standard `accRewardPerShare` model (used in MasterChef-style contracts).

---

## Architecture

### Core Features

- Per-second reward emission
- Proportional reward distribution
- O(1) reward accounting (no loops)
- Reentrancy protection
- Owner-controlled reward rate

---

## Reward Calculation Logic

The system distributes rewards continuously per second.

### Global Variables

- `rewardRate` → Tokens emitted per second
- `lastUpdateTime` → Last timestamp when pool was updated
- `accRewardPerShare` → Accumulated rewards per token staked
- `totalStaked` → Total tokens staked in contract

---

### Pool Update Formula

When `updatePool()` runs:

```

timeElapsed = block.timestamp - lastUpdateTime
reward = timeElapsed * rewardRate

accRewardPerShare += reward / totalStaked

```

To preserve precision:

```

accRewardPerShare is scaled by 1e12

```

---

### User Reward Formula

Each user stores:

```

user.amount
user.rewardDebt

```

Pending rewards:

```

pending = (user.amount * accRewardPerShare) - rewardDebt

```

After claiming or staking:

```

rewardDebt = user.amount * accRewardPerShare

```

This prevents double claiming.

---

## Contract Functions

### stake(uint256 amount)

- Transfers tokens from user
- Updates pool
- Claims pending rewards (if any)
- Updates user accounting

---

### withdraw(uint256 amount)

- Updates pool
- Claims pending rewards
- Transfers staked tokens back

---

### claim()

- Updates pool
- Transfers accumulated rewards

---

### setRewardRate(uint256 newRate)

- Only callable by owner
- Updates emission rate

---

## Security Considerations

The contract implements the following protections:

- ReentrancyGuard (OpenZeppelin)
- Checks-Effects-Interactions pattern
- Safe reward transfer fallback
- No iteration over users (gas safe)
- Proper rewardDebt accounting (prevents double claiming)

---

## Assumptions

- Rewards are paid in the same ERC20 token as staking token
- Contract must be pre-funded with reward tokens
- No emission cap is enforced
- No slashing or lockup period
- No emergencyWithdraw function included

---

## Limitations

This is a minimal staking implementation and does NOT include:

- Reward token separate from staking token
- Emission cap
- Vesting
- Pausable logic
- Upgradeability
- Slashing
- Governance integration

---

## Test Coverage

The test suite includes:

- Successful staking
- Reward accrual over time
- Reward claiming
- Multiple user reward distribution
- Withdraw logic
- Zero staking prevention
- Zero withdraw prevention
- Over-withdraw prevention
- Reward reset after claim
- Owner reward rate update

Run tests:

```

npx hardhat test

```

---

## Installation & Setup

Install dependencies:

```

npm install

```

Compile contracts:

```

npx hardhat compile

```

Run tests:

```

npx hardhat test

```

---

## File Structure

```

contracts/
├── Staking.sol
├── ERC20Mock.sol

test/
├── Staking.test.js

hardhat.config.cjs

```

---

## Future Improvements

- Add reward cap
- Add emergencyWithdraw
- Add separate reward token
- Add upgradeable proxy pattern
- Add fuzz testing
- Add invariant testing
- Add emission schedule decay

---

## Conclusion

This staking contract demonstrates:

- Efficient reward accounting
- Proper state management
- Deterministic per-second emission
- Secure reward distribution
- Clean and tested architecture

It serves as a strong foundation for building more advanced staking systems.
```

---

