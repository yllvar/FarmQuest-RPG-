#!/bin/bash

# Security Check Script
# Run before deployment to catch common issues
# Avoid over-automating; keep checks simple and fast

set -e

echo "🔒 Running Security Checks"
echo "=========================="
echo ""

# Colors
GREEN='\033[0.32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Track issues
WARNINGS=0
ERRORS=0

# 1. Check for .env files in git
echo "1️⃣  Checking for leaked secrets..."
if git ls-files | grep -q "\.env$"; then
    echo -e "${RED}❌ ERROR: .env file is tracked in git${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${GREEN}✅ No .env files in git${NC}"
fi

# 2. Check for hardcoded private keys
echo ""
echo "2️⃣  Checking for hardcoded private keys..."
if grep -r "privateKey\|PRIVATE_KEY" contracts/ scripts/ --include="*.sol" --include="*.ts" | grep -v "process.env" | grep -q "."; then
    echo -e "${YELLOW}⚠️  WARNING: Possible hardcoded private key found${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✅ No hardcoded private keys${NC}"
fi

# 3. Run Solhint
echo ""
echo "3️⃣  Running Solhint static analysis..."
if npx solhint 'contracts/**/*.sol'; then
    echo -e "${GREEN}✅ Solhint passed${NC}"
else
    echo -e "${RED}❌ Solhint found issues${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 4. Check for console.log in contracts
echo ""
echo "4️⃣  Checking for console.log in contracts..."
if grep -r "console.log" contracts/ --include="*.sol" | grep -q "."; then
    echo -e "${YELLOW}⚠️  WARNING: console.log found in contracts (remove before deploy)${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✅ No console.log in contracts${NC}"
fi

# 5. Check for TODO/FIXME comments
echo ""
echo "5️⃣  Checking for TODO/FIXME comments..."
TODO_COUNT=$(grep -r "TODO\|FIXME" contracts/ --include="*.sol" | wc -l | tr -d ' ')
if [ "$TODO_COUNT" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  WARNING: $TODO_COUNT TODO/FIXME comments found${NC}"
    grep -r "TODO\|FIXME" contracts/ --include="*.sol" | head -5
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✅ No TODO/FIXME comments${NC}"
fi

# 6. Check contract sizes
echo ""
echo "6️⃣  Checking contract sizes..."
npx hardhat size-contracts || echo -e "${YELLOW}⚠️  Could not check contract sizes${NC}"

# 7. Run tests
echo ""
echo "7️⃣  Running test suite..."
if npm test; then
    echo -e "${GREEN}✅ All tests passed${NC}"
else
    echo -e "${RED}❌ Tests failed${NC}"
    ERRORS=$((ERRORS + 1))
fi

# Summary
echo ""
echo "=========================="
echo "📊 Security Check Summary"
echo "=========================="
echo -e "Warnings: ${YELLOW}$WARNINGS${NC}"
echo -e "Errors: ${RED}$ERRORS${NC}"
echo ""

if [ $ERRORS -gt 0 ]; then
    echo -e "${RED}❌ Security check FAILED${NC}"
    echo "Fix errors before deploying"
    exit 1
elif [ $WARNINGS -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Security check passed with warnings${NC}"
    echo "Review warnings before deploying"
    exit 0
else
    echo -e "${GREEN}✅ Security check PASSED${NC}"
    exit 0
fi
