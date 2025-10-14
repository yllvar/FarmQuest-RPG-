# 🔒 Security Checklist

**Pre-Deployment Security Review**  
Avoid huge formal audits for MVP, but cover key security aspects.

---

## ✅ Smart Contract Security

### **Critical Issues** (Must Fix)

- [ ] **Reentrancy Protection**
  - All state-changing functions use `ReentrancyGuard`
  - Check: `stake()`, `withdraw()`, `claimReward()`
  - Test: Run reentrancy attack simulation

- [ ] **Access Control**
  - Only `MINTER_ROLE` can mint NFTs
  - Owner privileges limited and documented
  - No admin functions without role checks

- [ ] **Integer Overflow/Underflow**
  - Using Solidity 0.8.x (built-in protection)
  - Verify all arithmetic operations
  - Check XP calculation for edge cases

- [ ] **Front-Running Protection**
  - Stake/withdraw operations are atomic
  - No price oracle manipulation vectors
  - Consider cooldown periods if needed

- [ ] **Input Validation**
  - Amount > 0 checks on all functions
  - Address validation (not zero address)
  - Range checks on multipliers (100-300)

### **High Priority**

- [ ] **Gas Optimization**
  - Loops bounded (no unbounded arrays)
  - Storage access minimized
  - Events emitted efficiently

- [ ] **Token Approval**
  - Users must approve before staking
  - Check allowance properly
  - Handle failed transfers

- [ ] **Reward Calculation**
  - Rewards calculated off-chain or cached
  - No DOS via complex calculations
  - Precision loss handled

- [ ] **Emergency Controls**
  - Pause functionality if critical bug found
  - Withdrawal always possible (even when paused)
  - Admin cannot steal user funds

### **Medium Priority**

- [ ] **Event Emissions**
  - All state changes emit events
  - Events include indexed parameters
  - XPEvent emitted correctly

- [ ] **Code Clarity**
  - No dead code or unused variables
  - Comments explain complex logic
  - Function names descriptive

---

## 🔐 Backend Security

### **Critical Issues**

- [ ] **API Authentication**
  - Service role key never exposed to frontend
  - Webhook signature verification enabled
  - HMAC secrets generated securely (`openssl rand -hex 32`)

- [ ] **SQL Injection**
  - All queries use parameterized statements (Supabase handles this)
  - No raw SQL with user input
  - RLS policies enabled

- [ ] **Rate Limiting**
  - Rate limits on all public endpoints
  - Higher limits for authenticated users
  - DDoS protection (Vercel handles this)

- [ ] **Environment Variables**
  - All secrets in `.env` (gitignored)
  - No secrets in code
  - Different keys for dev/prod

### **High Priority**

- [ ] **Input Validation**
  - Wallet addresses validated
  - XP amounts within expected range
  - Action types whitelisted

- [ ] **Idempotency**
  - Duplicate webhooks handled gracefully
  - tx_hash uniqueness enforced
  - No double-counting XP

- [ ] **Error Handling**
  - Errors logged but not exposed
  - Graceful degradation on DB failures
  - Return 200 even on errors (prevent retry storms)

### **Medium Priority**

- [ ] **CORS Configuration**
  - Only allow trusted origins
  - Credentials not included in public requests
  - Preflight requests handled

- [ ] **Logging**
  - No sensitive data in logs
  - Errors logged with context
  - Audit trail for admin actions

---

## 🎨 Frontend Security

### **Critical Issues**

- [ ] **Private Key Management**
  - Users control own private keys (MetaMask, etc.)
  - No private keys stored locally
  - Wallet connection via RainbowKit

- [ ] **Transaction Signing**
  - All transactions reviewed in wallet before signing
  - Clear transaction descriptions
  - Gas limits reasonable

- [ ] **XSS Protection**
  - All user input sanitized
  - No `dangerouslySetInnerHTML`
  - Content Security Policy headers

### **High Priority**

- [ ] **API Key Exposure**
  - Only anon key used in frontend
  - Service role key never bundled
  - WalletConnect project ID public (safe)

- [ ] **Data Validation**
  - Validate all API responses
  - Handle null/undefined gracefully
  - Type checking with TypeScript

- [ ] **Error Messages**
  - No sensitive info in error messages
  - User-friendly error displays
  - Errors don't reveal system details

---

## 🗄️ Database Security

### **Critical Issues**

- [ ] **Row Level Security (RLS)**
  - RLS enabled on all tables
  - Public read access only
  - Service role for writes only

- [ ] **Data Validation**
  - CHECK constraints on columns
  - Foreign key relationships
  - Unique constraints (tx_hash)

- [ ] **Backup Strategy**
  - Supabase auto-backups enabled
  - Test restore process
  - Point-in-time recovery available

### **High Priority**

- [ ] **Indexes**
  - Indexes on frequently queried columns
  - No full table scans
  - Query performance monitored

- [ ] **Triggers**
  - Triggers tested thoroughly
  - No infinite loops
  - Error handling in triggers

---

## 🧪 Testing Coverage

### **Unit Tests**

- [ ] **Contract Tests**
  - Stake flow tested
  - Withdraw flow tested
  - Claim flow tested
  - XP event emissions verified
  - Edge cases covered (zero amounts, etc.)
  - Reentrancy tests

- [ ] **Backend Tests**
  - API endpoint tests
  - Webhook signature verification
  - Rate limiting tests
  - Idempotency tests

### **Integration Tests**

- [ ] **End-to-End Flow**
  - Contract event → Webhook → Database
  - Multiple events aggregated correctly
  - Badge awarding automated
  - Frontend displays correct data

### **Security Tests**

- [ ] **Attack Simulations**
  - Reentrancy attack blocked
  - Fake webhook rejected
  - Duplicate events handled
  - Unauthorized access prevented

---

## 📊 Pre-Deployment Checklist

### **Smart Contracts**

- [ ] All tests passing (`npm test`)
- [ ] Solhint shows no errors
- [ ] Gas usage optimized
- [ ] Contract verified on BSCScan
- [ ] Ownership transferred to multisig (mainnet)

### **Backend API**

- [ ] Environment variables set correctly
- [ ] Database migration applied
- [ ] Triggers tested and working
- [ ] Rate limits configured
- [ ] Error logging enabled

### **Frontend**

- [ ] Contract addresses updated
- [ ] API endpoints pointing to production
- [ ] WalletConnect project ID set
- [ ] Build succeeds (`npm run build`)
- [ ] No console errors in production

### **Infrastructure**

- [ ] Supabase RLS policies enabled
- [ ] Backup strategy verified
- [ ] Monitoring/alerts configured
- [ ] Domain SSL configured
- [ ] DNS records correct

---

## 🚨 Emergency Procedures

### **If Critical Bug Found**

1. **Pause Contract** (if pause functionality exists)
2. **Stop accepting new stakes**
3. **Allow withdrawals to continue**
4. **Notify users via:**
   - Frontend banner
   - Twitter/Discord
   - Email (if available)
5. **Fix and redeploy**
6. **Audit fix before unpause**

### **If Database Compromised**

1. **Rotate all API keys immediately**
2. **Restore from backup**
3. **Review audit logs**
4. **Notify affected users**
5. **Implement additional security measures**

### **If Frontend Compromised**

1. **Take down site immediately**
2. **Review and remove malicious code**
3. **Check for injected scripts**
4. **Scan for backdoors**
5. **Redeploy from clean source**

---

## 🔧 Security Tools

### **Static Analysis**

```bash
# Solidity
npx solhint 'contracts/**/*.sol'

# TypeScript
npx eslint '**/*.ts'

# All checks
./scripts/security-check.sh
```

### **Test Coverage**

```bash
# Contract coverage
npx hardhat coverage

# Backend coverage
npm run test:coverage
```

### **Gas Profiling**

```bash
npx hardhat test --gas-reporter
```

---

## 📝 Security Audit Scope (Optional)

If you decide to get a professional audit, focus on:

1. **Smart Contracts** (highest priority)
   - FarmCore.sol
   - BoostNFT.sol
   - Access control
   - Reentrancy
   - Arithmetic

2. **Webhook Security** (medium priority)
   - Signature verification
   - Replay attacks
   - Idempotency

3. **Database Security** (low priority)
   - RLS policies
   - Trigger logic
   - Data integrity

**Estimated Cost:**

- Quick review: $1,000 - $3,000
- Full audit: $5,000 - $15,000

**Recommended Auditors:**

- ConsenSys Diligence
- OpenZeppelin
- Trail of Bits
- Quantstamp

---

## ✅ Sign-Off

Before deploying to mainnet:

- [ ] All critical issues resolved
- [ ] High priority issues addressed
- [ ] Tests passing with > 80% coverage
- [ ] Security checklist complete
- [ ] Team review completed
- [ ] Documentation updated

**Deployment approved by:** ******\_\_\_******  
**Date:** ******\_\_\_******  
**Network:** BSC Mainnet / Testnet

---

**Remember:** Security is an ongoing process, not a one-time check. Monitor, update, and respond to new threats continuously.
