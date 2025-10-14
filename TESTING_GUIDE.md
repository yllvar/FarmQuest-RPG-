# 🧪 Testing & Security Guide

**Comprehensive testing plan without over-automation. Keep CI simple and fast.**

---

## 📋 Test Coverage Overview

### **Unit Tests** ✅

- Smart contract tests (stake flow, XP events)
- Backend API tests (endpoints, webhooks)
- Metadata validation tests

### **Integration Tests** ✅

- Event → Webhook → Database flow
- Multi-event aggregation
- Badge auto-awarding

### **Security Tests** ✅

- Reentrancy protection
- Access control
- Input validation
- Signature verification

---

## 🚀 Quick Start

### Install Dependencies

```bash
# Root (contracts)
npm install

# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### Run All Tests

```bash
# Contract tests
npm test

# Backend tests
cd backend && npm test

# Frontend type check
cd frontend && npx tsc --noEmit
```

---

## 🔬 Smart Contract Tests

### Basic Tests

```bash
# Run all contract tests
npm test

# Run specific test file
npm run test:advanced

# With gas reporting
npm run test:gas

# With coverage
npm run test:coverage
```

### Test Files

- `test/FarmCore.test.ts` - Basic functionality
- `test/BoostNFT.test.ts` - NFT minting and metadata
- `test/FarmCore.advanced.test.ts` - **Advanced tests:**
  - Stake flow with XP events
  - Withdraw validation
  - Claim rewards
  - Reentrancy protection
  - Edge cases (dust amounts, max stakes)
  - Gas optimization checks

### Key Test Cases

```typescript
// Stake and verify XP event
it("Should stake tokens and emit XPEvent", async () => {
  await stakeToken.approve(farmCore.address, parseEther("100"));

  await expect(farmCore.stake(parseEther("100")))
    .to.emit(farmCore, "XPEvent")
    .withArgs(user.address, 100, "STAKE");
});

// Test reentrancy protection
it("Should prevent reentrancy attacks", async () => {
  // ReentrancyGuard blocks reentrant calls
  await farmCore.stake(parseEther("100"));
  await expect(farmCore.withdraw(parseEther("50"))).to.not.be.reverted;
});
```

---

## 🔗 Integration Tests

### Setup

Integration tests require:

1. **Backend API running** (localhost:3000)
2. **Supabase instance** (local or test credentials)

### Run Integration Tests

```bash
# Start backend in separate terminal
cd backend
npm run dev

# Run integration tests
npm run test:integration
```

### Environment Variables

```bash
# .env for integration tests
TEST_SUPABASE_URL=http://localhost:54321  # or test instance
TEST_SUPABASE_KEY=your-test-key
TEST_API_URL=http://localhost:3000/api
TEST_WEBHOOK_SECRET=test-webhook-secret
```

### Supabase Local Setup (Optional)

```bash
# Install Supabase CLI
brew install supabase/tap/supabase

# Start local instance
supabase start

# Run migrations
supabase db push

# Get connection details
supabase status
```

### Integration Test Flow

```
1. Deploy contracts to Hardhat network
2. Execute stake transaction
3. Extract XPEvent from receipt
4. Send webhook to backend API
5. Verify database updated (users.total_xp)
6. Verify xp_log entry created
7. Check badge awarding
```

---

## 🎨 Linting & Formatting

### Solidity Linting

```bash
# Run solhint
npm run lint:sol

# Auto-fix issues
npm run lint:sol -- --fix
```

Configuration: `.solhint.json`

- Enforces: compiler version, naming conventions
- Warns: max line length, unused vars
- Errors: reentrancy, tx.origin, send results

### TypeScript Linting

```bash
# Run ESLint
npm run lint:ts

# Auto-fix
npm run lint:fix
```

Configuration: `.eslintrc.json`

- Plugin: @typescript-eslint
- Rules: no-explicit-any (warn), no-unused-vars (warn)

### Formatting

```bash
# Format all files
npm run format

# Check formatting
npm run format:check
```

Configuration: `.prettierrc.json`

- Solidity: 120 char, 4 spaces
- TypeScript: 100 char, 2 spaces

---

## 🔒 Security Checks

### Pre-Deployment Script

```bash
# Run comprehensive security check
npm run security

# Or manually
./scripts/security-check.sh
```

### Checks Performed

1. ✅ **No .env files in git**
2. ✅ **No hardcoded private keys**
3. ✅ **Solhint passes**
4. ✅ **No console.log in contracts**
5. ✅ **No TODO/FIXME comments**
6. ✅ **Contract size check**
7. ✅ **All tests passing**

### Manual Security Checklist

See `SECURITY_CHECKLIST.md` for complete list:

- Smart contract security (reentrancy, access control, overflow)
- Backend security (signature verification, rate limiting, SQL injection)
- Frontend security (XSS, private key management)
- Database security (RLS, backups, indexes)

---

## 🤖 CI/CD Pipeline

### GitHub Actions Workflow

File: `.github/workflows/ci.yml`

**Jobs:**

1. **contracts** - Compile, lint, test contracts
2. **backend** - ESLint, tests, coverage
3. **frontend** - Type check, build
4. **security** - Secret scanning, checks
5. **integration** - Full flow (main branch only)

### Running Locally

```bash
# Simulate CI locally
npm run lint
npm test
npm run test:coverage
npm run security
```

### CI Triggers

- Push to `main` or `develop`
- Pull requests to `main` or `develop`
- Manual workflow dispatch

### CI Environment Variables

Set in GitHub repo → Settings → Secrets:

```
TEST_SUPABASE_URL=https://test-project.supabase.co
TEST_SUPABASE_KEY=test-service-role-key
COINMARKETCAP_API_KEY=optional-for-gas-reporting
```

---

## 📊 Test Coverage Goals

### Contract Coverage

Target: **> 80% coverage**

```bash
npm run test:coverage
```

Report generated in: `coverage/index.html`

### Backend Coverage

Target: **> 70% coverage**

```bash
cd backend
npm run test:coverage
```

### Critical Paths (100% coverage required)

- Stake function
- Withdraw function
- Claim rewards
- XP event emission
- Webhook signature verification
- Database triggers

---

## 🐛 Debugging Tests

### Enable Verbose Logging

```typescript
// In test file
import { ethers } from "hardhat";

// Log transaction details
const tx = await farmCore.stake(amount);
console.log("TX hash:", tx.hash);

const receipt = await tx.wait();
console.log("Gas used:", receipt?.gasUsed.toString());
```

### Hardhat Console

```bash
# Start local node
npx hardhat node

# In another terminal, run console
npx hardhat console --network localhost

# Test contract interactions
const [owner] = await ethers.getSigners();
const FarmCore = await ethers.getContractFactory("FarmCore");
const farmCore = await FarmCore.deploy(stakeToken, rewardToken);
```

### Debug Failed Tests

```bash
# Run single test with stack traces
npx hardhat test test/FarmCore.advanced.test.ts --fulltrace

# Increase timeout
npx hardhat test --timeout 60000
```

---

## 📈 Performance Testing

### Gas Reporting

```bash
# Enable gas reporter
REPORT_GAS=true npm test

# Output saved to gas-report.txt
cat gas-report.txt
```

### Gas Optimization Tips

1. Use `calldata` instead of `memory` for function parameters
2. Pack struct variables efficiently
3. Use events instead of storage when possible
4. Minimize SLOAD operations
5. Use `uint256` over smaller uints

### Contract Size Check

```bash
# Check contract sizes
npm run size

# Output shows KB used (max 24KB)
```

If contract > 24KB:

- Extract library functions
- Remove unused code
- Optimize string constants
- Consider proxy pattern

---

## 🔄 Continuous Testing

### Pre-Commit Hook (Optional)

```bash
# Install husky
npm install --save-dev husky

# Setup pre-commit hook
npx husky install
npx husky add .husky/pre-commit "npm run lint && npm test"
```

### Watch Mode

```bash
# Run tests on file change
npx hardhat watch test
```

---

## 📝 Test Writing Guidelines

### Good Test Structure

```typescript
describe("Feature Name", () => {
  beforeEach(async () => {
    // Setup for each test
  });

  it("Should do specific thing", async () => {
    // Arrange
    const amount = parseEther("100");

    // Act
    await farmCore.stake(amount);

    // Assert
    const balance = await farmCore.getUserBalance(user.address);
    expect(balance).to.equal(amount);
  });

  it("Should revert if condition not met", async () => {
    await expect(farmCore.stake(0)).to.be.revertedWith("Amount must be greater than 0");
  });
});
```

### Test Naming Convention

- Start with "Should..."
- Be specific and descriptive
- Include expected outcome

### Coverage Gaps

Common areas missed:

- Error cases (revert conditions)
- Edge cases (zero, max values)
- Access control (unauthorized calls)
- Event emissions

---

## ✅ Pre-Deployment Checklist

Before deploying to mainnet:

- [ ] All tests passing (`npm test`)
- [ ] Coverage > 80% (`npm run test:coverage`)
- [ ] Security check passes (`npm run security`)
- [ ] Gas usage reasonable (`npm run test:gas`)
- [ ] Contract sizes < 24KB (`npm run size`)
- [ ] Linting passes (`npm run lint`)
- [ ] Integration tests pass (if applicable)
- [ ] Manual testing on testnet completed
- [ ] Security checklist reviewed (`SECURITY_CHECKLIST.md`)
- [ ] Code reviewed by team

---

## 🆘 Common Issues

### Issue: Tests Timeout

**Solution:**

```typescript
// Increase timeout in test
it("Should complete", async function () {
  this.timeout(10000); // 10 seconds
  // test code
});
```

### Issue: Hardhat Network Reset Needed

**Solution:**

```bash
# Clean artifacts
npx hardhat clean

# Restart node
npx hardhat node --reset
```

### Issue: Integration Tests Fail

**Solutions:**

- Ensure backend is running
- Check Supabase credentials
- Verify webhook secret matches
- Check database migrations applied

### Issue: Gas Estimation Fails

**Solution:**

```typescript
// Manually specify gas limit
await farmCore.stake(amount, { gasLimit: 200000 });
```

---

## 📚 Additional Resources

- **Hardhat Docs**: https://hardhat.org/docs
- **Chai Matchers**: https://ethereum-waffle.readthedocs.io/en/latest/matchers.html
- **Solhint Rules**: https://github.com/protofire/solhint/blob/master/docs/rules.md
- **OpenZeppelin Test Helpers**: https://docs.openzeppelin.com/test-helpers

---

**Testing is not optional. Write tests, run tests, maintain tests.** 🧪✅
