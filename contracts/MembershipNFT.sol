// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MembershipNFT is ERC721, Ownable {
    uint256 private _tokenIdCounter;
    
    struct MembershipData {
        address creator;
        uint256 tierId;
        uint256 expiryTimestamp;
        bool isActive;
    }
    
    mapping(uint256 => MembershipData) public memberships;
    mapping(address => mapping(address => uint256[])) public userMemberships; // user => creator => tokenIds
    
    event MembershipMinted(
        uint256 indexed tokenId,
        address indexed user,
        address indexed creator,
        uint256 tierId,
        uint256 expiryTimestamp
    );
    
    event MembershipRenewed(
        uint256 indexed tokenId,
        uint256 newExpiryTimestamp
    );
    
    constructor() ERC721("CreatorMembership", "CMEM") Ownable(msg.sender) {}
    
    function mintMembership(
        address to,
        address creator,
        uint256 tierId,
        uint256 durationDays
    ) external onlyOwner returns (uint256) {
        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;
        
        uint256 expiryTimestamp = block.timestamp + (durationDays * 1 days);
        
        _safeMint(to, tokenId);
        
        memberships[tokenId] = MembershipData({
            creator: creator,
            tierId: tierId,
            expiryTimestamp: expiryTimestamp,
            isActive: true
        });
        
        userMemberships[to][creator].push(tokenId);
        
        emit MembershipMinted(tokenId, to, creator, tierId, expiryTimestamp);
        
        return tokenId;
    }
    
    function renewMembership(uint256 tokenId, uint256 additionalDays) external onlyOwner {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        MembershipData storage membership = memberships[tokenId];
        
        uint256 newExpiry = membership.expiryTimestamp > block.timestamp
            ? membership.expiryTimestamp + (additionalDays * 1 days)
            : block.timestamp + (additionalDays * 1 days);
        
        membership.expiryTimestamp = newExpiry;
        membership.isActive = true;
        
        emit MembershipRenewed(tokenId, newExpiry);
    }
    
    function cancelMembership(uint256 tokenId) external onlyOwner {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        memberships[tokenId].isActive = false;
    }
    
    function isActiveMembership(uint256 tokenId) public view returns (bool) {
        MembershipData memory membership = memberships[tokenId];
        return membership.isActive && membership.expiryTimestamp > block.timestamp;
    }
    
    function getUserMembershipsForCreator(address user, address creator) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return userMemberships[user][creator];
    }
    
    function getMembershipData(uint256 tokenId) 
        external 
        view 
        returns (
            address creator,
            uint256 tierId,
            uint256 expiryTimestamp,
            bool isActive
        ) 
    {
        MembershipData memory membership = memberships[tokenId];
        return (
            membership.creator,
            membership.tierId,
            membership.expiryTimestamp,
            membership.isActive && membership.expiryTimestamp > block.timestamp
        );
    }
    
    function _update(address to, uint256 tokenId, address auth) 
        internal 
        override 
        returns (address) 
    {
        address from = _ownerOf(tokenId);
        
        // Remove from old owner's mapping
        if (from != address(0) && to != from) {
            MembershipData memory membership = memberships[tokenId];
            uint256[] storage tokens = userMemberships[from][membership.creator];
            for (uint256 i = 0; i < tokens.length; i++) {
                if (tokens[i] == tokenId) {
                    tokens[i] = tokens[tokens.length - 1];
                    tokens.pop();
                    break;
                }
            }
        }
        
        // Add to new owner's mapping
        if (to != address(0) && to != from) {
            MembershipData memory membership = memberships[tokenId];
            userMemberships[to][membership.creator].push(tokenId);
        }
        
        return super._update(to, tokenId, auth);
    }
}
