
 // SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {
    ERC20
} from "@openzeppelin/contracts@5.2.0/token/ERC20/ERC20.sol";

/**
 * @title WEXToken
 * @notice Restricted utility reward token for
 *         the WASTEEX circular economy protocol.
 * @dev Academic prototype for testnet use only.
 */
contract WEXToken is ERC20 {

    address public immutable administrator;
    address public marketplace;

    uint256 public totalIssued;
    uint256 public totalBurned;

    error Unauthorized();
    error InvalidAddress();
    error InvalidAmount();
    error MarketplaceAlreadyConfigured();
    error TransfersRestricted();

    event MarketplaceConfigured(
        address indexed marketplace
    );

    event RewardIssued(
        address indexed supplier,
        uint256 amount
    );

    event RewardBurned(
        address indexed supplier,
        uint256 amount
    );

    constructor()
        ERC20("Waste Exchange Token", "WEX")
    {
        administrator = msg.sender;
    }

    modifier onlyAdministrator() {
        if (msg.sender != administrator) {
            revert Unauthorized();
        }
        _;
    }

    modifier onlyMarketplace() {
        if (msg.sender != marketplace) {
            revert Unauthorized();
        }
        _;
    }

    /**
     * WEX uses whole-token denominations.
     */
    function decimals()
        public
        pure
        override
        returns (uint8)
    {
        return 0;
    }

    /**
     * Configure the authorized marketplace once.
     */
    function configureMarketplace(
        address marketplaceAddress
    )
        external
        onlyAdministrator
    {
        if (marketplace != address(0)) {
            revert MarketplaceAlreadyConfigured();
        }

        if (
            marketplaceAddress == address(0) ||
            marketplaceAddress.code.length == 0
        ) {
            revert InvalidAddress();
        }

        marketplace = marketplaceAddress;

        emit MarketplaceConfigured(
            marketplaceAddress
        );
    }

    /**
     * Issue rewards through the marketplace.
     */
    function mintReward(
        address supplier,
        uint256 amount
    )
        external
        onlyMarketplace
    {
        if (supplier == address(0)) {
            revert InvalidAddress();
        }

        if (amount == 0) {
            revert InvalidAmount();
        }

        totalIssued += amount;

        _mint(supplier, amount);

        emit RewardIssued(supplier, amount);
    }

    /**
     * Burn tokens through authorized redemption.
     */
    function burnReward(
        address supplier,
        uint256 amount
    )
        external
        onlyMarketplace
    {
        if (supplier == address(0)) {
            revert InvalidAddress();
        }

        if (amount == 0) {
            revert InvalidAmount();
        }

        _burn(supplier, amount);

        totalBurned += amount;

        emit RewardBurned(supplier, amount);
    }

    /**
     * Allow issuance and burning, but prohibit
     * ordinary wallet-to-wallet token transfers.
     */
    function _update(
        address from,
        address to,
        uint256 value
    )
        internal
        override
    {
        if (
            from != address(0) &&
            to != address(0)
        ) {
            revert TransfersRestricted();
        }

        super._update(from, to, value);
    }

    function outstandingSupply()
        external
        view
        returns (uint256)
    {
        return totalSupply();
    }
}
