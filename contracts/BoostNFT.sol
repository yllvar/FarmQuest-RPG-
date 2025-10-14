// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title BoostNFT
 * @notice ERC-721 NFTs with APY multipliers for gamified farming
 * @dev DO NOT over-engineer — keep on-chain logic minimal; offload gamification to Supabase
 * 
 * Key features:
 * - Mint NFTs with rarity tiers and multipliers
 * - Role-based minting (MINTER_ROLE for backend/admin)
 * - On-chain metadata storage (rarity, multiplier)
 * - IPFS/Supabase URI for off-chain attributes
 */
contract BoostNFT is ERC721URIStorage, AccessControl, ReentrancyGuard {
    /// @notice Role identifier for addresses allowed to mint NFTs
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");

    /// @notice Counter for token IDs
    uint256 private _tokenIdCounter;

    /// @notice Boost information for each NFT
    struct BoostInfo {
        uint256 multiplier; // Multiplier in basis points (e.g., 120 = 1.2x)
        string rarity;      // Rarity tier: Common, Rare, Epic, Legendary
        uint256 mintedAt;   // Timestamp when minted
    }

    /// @notice Mapping from token ID to boost attributes
    mapping(uint256 => BoostInfo) public boosts;

    /// @notice Mapping of rarity tier to max multiplier (for validation)
    mapping(string => uint256) public rarityMaxMultiplier;

    /* ========== EVENTS ========== */

    /**
     * @notice Emitted when a new Boost NFT is minted
     * @param tokenId ID of the minted token
     * @param to Recipient address
     * @param rarity Rarity tier
     * @param multiplier APY multiplier in basis points
     */
    event BoostNFTMinted(
        uint256 indexed tokenId,
        address indexed to,
        string rarity,
        uint256 multiplier
    );

    /**
     * @notice Emitted when XP is earned from NFT minting
     * @param user Address of the user
     * @param xpAmount XP points earned
     * @param action Action that triggered XP
     */
    event XPEvent(address indexed user, uint256 xpAmount, string action);

    /**
     * @notice Emitted when rarity tier limits are updated
     * @param rarity Rarity tier name
     * @param maxMultiplier Maximum multiplier for this tier
     */
    event RarityLimitUpdated(string rarity, uint256 maxMultiplier);

    /* ========== CONSTRUCTOR ========== */

    /**
     * @notice Initialize the Boost NFT contract
     * @param defaultAdmin Address that will be granted DEFAULT_ADMIN_ROLE
     * @param minter Address that will be granted MINTER_ROLE
     */
    constructor(
        address defaultAdmin,
        address minter
    ) ERC721("Farm Boost NFT", "FBNFT") {
        require(defaultAdmin != address(0), "Invalid admin address");
        require(minter != address(0), "Invalid minter address");

        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(MINTER_ROLE, minter);

        // Set default rarity tier limits (multiplier in basis points)
        rarityMaxMultiplier["Common"] = 110;     // 1.1x max
        rarityMaxMultiplier["Rare"] = 130;       // 1.3x max
        rarityMaxMultiplier["Epic"] = 150;       // 1.5x max
        rarityMaxMultiplier["Legendary"] = 200;  // 2.0x max
    }

    /* ========== VIEWS ========== */

    /**
     * @notice Get boost information for a token
     * @param tokenId Token ID
     * @return multiplier APY multiplier in basis points
     * @return rarity Rarity tier
     * @return mintedAt Timestamp when minted
     */
    function getBoostInfo(uint256 tokenId)
        external
        view
        returns (
            uint256 multiplier,
            string memory rarity,
            uint256 mintedAt
        )
    {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        BoostInfo storage boost = boosts[tokenId];
        return (boost.multiplier, boost.rarity, boost.mintedAt);
    }

    /**
     * @notice Get all NFTs owned by an address
     * @param owner Address to query
     * @return tokenIds Array of token IDs owned
     */
    function tokensOfOwner(address owner) external view returns (uint256[] memory) {
        uint256 tokenCount = balanceOf(owner);
        uint256[] memory tokenIds = new uint256[](tokenCount);
        uint256 index = 0;

        for (uint256 i = 1; i <= _tokenIdCounter; i++) {
            if (_ownerOf(i) == owner) {
                tokenIds[index] = i;
                index++;
                if (index == tokenCount) break;
            }
        }

        return tokenIds;
    }

    /**
     * @notice Get total number of NFTs minted
     * @return Total supply of NFTs
     */
    function totalSupply() external view returns (uint256) {
        return _tokenIdCounter;
    }

    /* ========== MUTATIVE FUNCTIONS ========== */

    /**
     * @notice Mint a new Boost NFT
     * @param to Recipient address
     * @param rarity Rarity tier (Common, Rare, Epic, Legendary)
     * @param multiplier APY multiplier in basis points (e.g., 120 = 1.2x)
     * @param uri Token URI pointing to metadata (IPFS or Supabase Storage)
     */
    function mint(
        address to,
        string memory rarity,
        uint256 multiplier,
        string memory uri
    ) external nonReentrant onlyRole(MINTER_ROLE) returns (uint256) {
        require(to != address(0), "Cannot mint to zero address");
        require(bytes(rarity).length > 0, "Rarity cannot be empty");
        require(multiplier >= 100, "Multiplier must be >= 100 (1.0x)");
        require(multiplier <= 300, "Multiplier cannot exceed 300 (3.0x)");
        require(bytes(uri).length > 0, "URI cannot be empty");

        // Validate rarity tier
        uint256 maxMultiplier = rarityMaxMultiplier[rarity];
        require(maxMultiplier > 0, "Invalid rarity tier");
        require(multiplier <= maxMultiplier, "Multiplier exceeds rarity limit");

        // Increment counter and mint
        _tokenIdCounter++;
        uint256 newTokenId = _tokenIdCounter;

        _safeMint(to, newTokenId);
        _setTokenURI(newTokenId, uri);

        // Store boost info
        boosts[newTokenId] = BoostInfo({
            multiplier: multiplier,
            rarity: rarity,
            mintedAt: block.timestamp
        });

        // Calculate XP based on rarity
        uint256 xpAmount = _calculateMintXP(rarity);
        if (xpAmount > 0) {
            emit XPEvent(to, xpAmount, "NFT_MINT");
        }

        emit BoostNFTMinted(newTokenId, to, rarity, multiplier);

        return newTokenId;
    }

    /**
     * @notice Burn an NFT (only owner can burn their own NFT)
     * @param tokenId Token ID to burn
     */
    function burn(uint256 tokenId) external {
        require(_ownerOf(tokenId) == msg.sender, "Not the token owner");
        delete boosts[tokenId];
        _burn(tokenId);
    }

    /* ========== ADMIN FUNCTIONS ========== */

    /**
     * @notice Update rarity tier multiplier limits
     * @param rarity Rarity tier name
     * @param maxMultiplier Maximum multiplier in basis points
     */
    function setRarityLimit(string memory rarity, uint256 maxMultiplier)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(bytes(rarity).length > 0, "Rarity cannot be empty");
        require(maxMultiplier >= 100, "Max multiplier must be >= 100");
        require(maxMultiplier <= 300, "Max multiplier cannot exceed 300");

        rarityMaxMultiplier[rarity] = maxMultiplier;
        emit RarityLimitUpdated(rarity, maxMultiplier);
    }

    /**
     * @notice Grant minter role to an address
     * @param account Address to grant role
     */
    function grantMinterRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        grantRole(MINTER_ROLE, account);
    }

    /**
     * @notice Revoke minter role from an address
     * @param account Address to revoke role
     */
    function revokeMinterRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        revokeRole(MINTER_ROLE, account);
    }

    /* ========== INTERNAL FUNCTIONS ========== */

    /**
     * @dev Calculate XP earned from minting an NFT based on rarity
     * @param rarity Rarity tier
     * @return XP amount
     */
    function _calculateMintXP(string memory rarity) internal pure returns (uint256) {
        bytes32 rarityHash = keccak256(abi.encodePacked(rarity));
        
        if (rarityHash == keccak256(abi.encodePacked("Common"))) {
            return 50;
        } else if (rarityHash == keccak256(abi.encodePacked("Rare"))) {
            return 150;
        } else if (rarityHash == keccak256(abi.encodePacked("Epic"))) {
            return 300;
        } else if (rarityHash == keccak256(abi.encodePacked("Legendary"))) {
            return 500;
        }
        
        return 10; // Default for unknown rarity
    }

    /* ========== OVERRIDES ========== */

    /**
     * @dev Required override for AccessControl and ERC721 supportsInterface
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
