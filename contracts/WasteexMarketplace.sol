
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./WEXToken.sol";

/**
 * @title WasteexMarketplace
 * @notice Demand-driven circular economy protocol.
 * @dev Academic proof of concept for testnet use only.
 *      Supports one complete UCO procurement order.
 */
contract WasteexMarketplace {

    // ==========================================
    // 1. CONTRACT CONFIGURATION
    // ==========================================

    WEXToken public immutable wexToken;

    address public immutable administrator;
    address public immutable verifier;
    address public immutable treasury;

    address public buyer;

    uint256 public constant REQUIRED_QUANTITY = 1000;
    uint256 public constant ORDER_PAYMENT = 0.01 ether;

    uint256 public constant SUPPLIER_SHARE = 85;
    uint256 public constant PLATFORM_SHARE = 12;
    uint256 public constant RESERVE_SHARE = 3;

    uint256 public constant REWARD_PER_WEX = 100000000000;

    uint256 public constant MAX_SUPPLIERS = 3;

    // ==========================================
    // 2. TRANSACTION STATE
    // ==========================================

    enum OrderStatus {
        NotCreated,
        OrderCreated,
        SupplyCommitted,
        PaymentDeposited,
        DeliveryConfirmed,
        VerificationCompleted,
        SettlementExecuted,
        RewardsIssued,
        Cancelled
    }

    OrderStatus public status;

    uint256 public committedQuantity;
    uint256 public acceptedQuantity;
    uint256 public deliveryDeadline;

    uint256 public escrowBalance;
    uint256 public rewardReserve;

    uint256 public supplierSettlement;
    uint256 public platformRevenue;
    uint256 public totalRewardIssued;
    uint256 public totalRedeemed;

    address[] public suppliers;

    mapping(address => uint256) public contributions;
    mapping(address => uint256) public acceptedContributions;
    mapping(address => uint256) public supplierPayments;
    mapping(address => uint256) public supplierRewards;
    mapping(address => uint256) public redeemedRewards;

    mapping(address => uint256) public withdrawable;

    bool private withdrawing;

    // ==========================================
    // 3. EVENTS
    // ==========================================

    event OrderCreated(
        address indexed buyer,
        uint256 quantity,
        uint256 payment,
        uint256 deadline
    );

    event SupplyRegistered(
        address indexed supplier,
        uint256 quantity,
        uint256 totalCommitted
    );

    event SupplyCompleted(uint256 quantity);

    event PaymentDeposited(
        address indexed buyer,
        uint256 amount
    );

    event DeliveryConfirmed(
        address indexed verifier,
        uint256 quantity
    );

    event VerificationCompleted(
        address indexed verifier,
        uint256 acceptedQuantity
    );

    event SettlementExecuted(
        uint256 supplierAmount,
        uint256 platformAmount,
        uint256 reserveAmount
    );

    event RewardsIssued(uint256 totalWEX);

    event RewardRedeemed(
        address indexed supplier,
        uint256 amount,
        uint256 serviceBenefit
    );

    event WithdrawalCompleted(
        address indexed account,
        uint256 amount
    );

    event OrderCancelled(uint256 refund);

    // ==========================================
    // 4. CONSTRUCTOR
    // ==========================================

    constructor(
        address tokenAddress,
        address verifierAddress,
        address treasuryAddress
    ) {
        require(
            tokenAddress != address(0) &&
            tokenAddress.code.length > 0,
            "Invalid token contract"
        );

        require(
            verifierAddress != address(0),
            "Invalid verifier"
        );

        require(
            treasuryAddress != address(0),
            "Invalid treasury"
        );

        require(
            verifierAddress != msg.sender &&
            verifierAddress != treasuryAddress,
            "Verifier must be separate"
        );

        wexToken = WEXToken(tokenAddress);

        administrator = msg.sender;
        verifier = verifierAddress;
        treasury = treasuryAddress;

        status = OrderStatus.NotCreated;
    }

    // ==========================================
    // 5. ACCESS CONTROL
    // ==========================================

    modifier onlyBuyer() {
        require(
            msg.sender == buyer,
            "Only buyer"
        );
        _;
    }

    modifier onlyVerifier() {
        require(
            msg.sender == verifier,
            "Only authorized verifier"
        );
        _;
    }

    modifier onlyAuthorizedOperator() {
        require(
            msg.sender == administrator ||
            msg.sender == buyer ||
            msg.sender == verifier,
            "Unauthorized operator"
        );
        _;
    }

    modifier atStatus(OrderStatus requiredStatus) {
        require(
            status == requiredStatus,
            "Invalid transaction stage"
        );
        _;
    }

    // ==========================================
    // 6. CREATE PURCHASE ORDER
    // ==========================================

    function createOrder()
        external
        atStatus(OrderStatus.NotCreated)
    {
        require(
            msg.sender != verifier &&
            msg.sender != administrator &&
            msg.sender != treasury,
            "Invalid buyer account"
        );

        buyer = msg.sender;

        deliveryDeadline = block.timestamp + 7 days;

        status = OrderStatus.OrderCreated;

        emit OrderCreated(
            buyer,
            REQUIRED_QUANTITY,
            ORDER_PAYMENT,
            deliveryDeadline
        );
    }

    // ==========================================
    // 7. SUPPLIER AGGREGATION
    // ==========================================

    function registerSupply(uint256 quantity)
        external
        atStatus(OrderStatus.OrderCreated)
    {
        require(
            block.timestamp <= deliveryDeadline,
            "Order expired"
        );

        require(
            msg.sender != buyer &&
            msg.sender != verifier &&
            msg.sender != administrator &&
            msg.sender != treasury,
            "Invalid supplier account"
        );

        require(
            quantity > 0,
            "Quantity must be positive"
        );

        require(
            committedQuantity + quantity <=
            REQUIRED_QUANTITY,
            "Exceeds required quantity"
        );

        if (contributions[msg.sender] == 0) {

            require(
                suppliers.length < MAX_SUPPLIERS,
                "Supplier limit reached"
            );

            suppliers.push(msg.sender);
        }

        contributions[msg.sender] += quantity;

        committedQuantity += quantity;

        emit SupplyRegistered(
            msg.sender,
            quantity,
            committedQuantity
        );

        if (committedQuantity == REQUIRED_QUANTITY) {

            status = OrderStatus.SupplyCommitted;

            emit SupplyCompleted(
                committedQuantity
            );
        }
    }

    // ==========================================
    // 8. BUYER ESCROW PAYMENT
    // ==========================================

    function depositPayment()
        external
        payable
        onlyBuyer
        atStatus(OrderStatus.SupplyCommitted)
    {
        require(
            block.timestamp <= deliveryDeadline,
            "Order expired"
        );

        require(
            msg.value == ORDER_PAYMENT,
            "Incorrect test payment"
        );

        require(
            escrowBalance == 0,
            "Payment already deposited"
        );

        escrowBalance = msg.value;

        status = OrderStatus.PaymentDeposited;

        emit PaymentDeposited(
            msg.sender,
            msg.value
        );
    }

    // ==========================================
    // 9. DELIVERY CONFIRMATION
    // ==========================================

    function confirmDelivery(uint256 quantity)
        external
        onlyVerifier
        atStatus(OrderStatus.PaymentDeposited)
    {
        require(
            block.timestamp <= deliveryDeadline,
            "Delivery deadline exceeded"
        );

        require(
            quantity == REQUIRED_QUANTITY,
            "Full delivery required for demo"
        );

        acceptedQuantity = quantity;

        status = OrderStatus.DeliveryConfirmed;

        emit DeliveryConfirmed(
            msg.sender,
            quantity
        );
    }

    // ==========================================
    // 10. AUTHORIZED VERIFICATION
    // ==========================================

    function completeVerification()
        external
        onlyVerifier
        atStatus(OrderStatus.DeliveryConfirmed)
    {
        require(
            block.timestamp <= deliveryDeadline,
            "Verification deadline exceeded"
        );

        require(
            acceptedQuantity == REQUIRED_QUANTITY,
            "Incomplete delivery"
        );

        for (uint256 i = 0; i < suppliers.length; i++) {

            address supplier = suppliers[i];

            acceptedContributions[supplier] =
                contributions[supplier];
        }

        status = OrderStatus.VerificationCompleted;

        emit VerificationCompleted(
            msg.sender,
            acceptedQuantity
        );
    }

    // ==========================================
    // 11. FINANCIAL SETTLEMENT
    // ==========================================

    function executeSettlement()
        external
        onlyAuthorizedOperator
        atStatus(OrderStatus.VerificationCompleted)
    {
        require(
            escrowBalance == ORDER_PAYMENT,
            "Insufficient escrow funding"
        );

        uint256 grossValue = escrowBalance;

        supplierSettlement =
            grossValue * SUPPLIER_SHARE / 100;

        platformRevenue =
            grossValue * PLATFORM_SHARE / 100;

        rewardReserve =
            grossValue -
            supplierSettlement -
            platformRevenue;

        uint256 allocatedPayment = 0;

        for (uint256 i = 0; i < suppliers.length; i++) {

            address supplier = suppliers[i];

            uint256 payment;

            if (i == suppliers.length - 1) {

                payment =
                    supplierSettlement -
                    allocatedPayment;

            } else {

                payment =
                    supplierSettlement *
                    acceptedContributions[supplier] /
                    acceptedQuantity;
            }

            allocatedPayment += payment;

            supplierPayments[supplier] += payment;

            withdrawable[supplier] += payment;
        }

        withdrawable[treasury] += platformRevenue;

        escrowBalance = 0;

        status = OrderStatus.SettlementExecuted;

        emit SettlementExecuted(
            supplierSettlement,
            platformRevenue,
            rewardReserve
        );
    }

    // ==========================================
    // 12. WEX REWARD ISSUANCE
    // ==========================================

    function issueRewards()
        external
        onlyAuthorizedOperator
        atStatus(OrderStatus.SettlementExecuted)
    {
        require(
            wexToken.marketplace() == address(this),
            "Token marketplace not configured"
        );

        require(
            rewardReserve > 0,
            "Reward reserve not funded"
        );

        uint256 totalReward =
            rewardReserve / REWARD_PER_WEX;

        require(
            totalReward > 0,
            "Insufficient reserve"
        );

        uint256 allocatedReward = 0;

        status = OrderStatus.RewardsIssued;

        for (uint256 i = 0; i < suppliers.length; i++) {

            address supplier = suppliers[i];

            uint256 reward;

            if (i == suppliers.length - 1) {

                reward =
                    totalReward -
                    allocatedReward;

            } else {

                reward =
                    totalReward *
                    acceptedContributions[supplier] /
                    acceptedQuantity;
            }

            allocatedReward += reward;

            supplierRewards[supplier] += reward;

            if (reward > 0) {

                wexToken.mintReward(
                    supplier,
                    reward
                );
            }
        }

        totalRewardIssued = totalReward;

        require(
            rewardReserve >=
            wexToken.totalSupply() * REWARD_PER_WEX,
            "Reserve coverage violation"
        );

        emit RewardsIssued(totalReward);
    }

    // ==========================================
    // 13. WEX REDEMPTION AND BURNING
    // ==========================================

    function redeemRewards(uint256 amount)
        external
        atStatus(OrderStatus.RewardsIssued)
    {
        require(
            acceptedContributions[msg.sender] > 0,
            "Only verified suppliers"
        );

        require(
            amount > 0,
            "Invalid redemption amount"
        );

        require(
            wexToken.balanceOf(msg.sender) >= amount,
            "Insufficient WEX balance"
        );

        uint256 serviceBenefit =
            amount * REWARD_PER_WEX;

        require(
            rewardReserve >= serviceBenefit,
            "Insufficient reward reserve"
        );

        rewardReserve -= serviceBenefit;

        redeemedRewards[msg.sender] += amount;

        totalRedeemed += amount;

        // Simulated service-provider compensation.
        // No ETH is paid directly to the supplier
        // as token cash redemption.

        withdrawable[treasury] += serviceBenefit;

        wexToken.burnReward(
            msg.sender,
            amount
        );

        require(
            rewardReserve >=
            wexToken.totalSupply() * REWARD_PER_WEX,
            "Reserve coverage violation"
        );

        emit RewardRedeemed(
            msg.sender,
            amount,
            serviceBenefit
        );
    }

    // ==========================================
    // 14. PAYMENT WITHDRAWAL
    // ==========================================

    function withdrawPayment() external {

        require(
            !withdrawing,
            "Reentrant withdrawal"
        );

        uint256 amount =
            withdrawable[msg.sender];

        require(
            amount > 0,
            "No payment available"
        );

        withdrawing = true;

        withdrawable[msg.sender] = 0;

        (bool success, ) =
            payable(msg.sender).call{
                value: amount
            }("");

        require(
            success,
            "Payment transfer failed"
        );

        withdrawing = false;

        emit WithdrawalCompleted(
            msg.sender,
            amount
        );
    }

    // ==========================================
    // 15. CANCELLATION AND REFUND
    // ==========================================

    function cancelOrder()
        external
        onlyBuyer
    {
        require(
            status == OrderStatus.OrderCreated ||
            status == OrderStatus.SupplyCommitted,
            "Cannot cancel at this stage"
        );

        status = OrderStatus.Cancelled;

        emit OrderCancelled(0);
    }

    function refundExpiredOrder()
        external
        onlyBuyer
    {
        require(
            block.timestamp > deliveryDeadline,
            "Deadline not reached"
        );

        require(
            status == OrderStatus.PaymentDeposited ||
            status == OrderStatus.DeliveryConfirmed,
            "Refund not available"
        );

        uint256 refund = escrowBalance;

        escrowBalance = 0;

        withdrawable[buyer] += refund;

        status = OrderStatus.Cancelled;

        emit OrderCancelled(refund);
    }

    // ==========================================
    // 16. BLOCKCHAIN VERIFICATION FUNCTIONS
    // ==========================================

    function getSuppliers()
        external
        view
        returns (address[] memory)
    {
        return suppliers;
    }

    function remainingQuantity()
        external
        view
        returns (uint256)
    {
        return REQUIRED_QUANTITY -
            committedQuantity;
    }

    function supplierCount()
        external
        view
        returns (uint256)
    {
        return suppliers.length;
    }

    function outstandingWEX()
        external
        view
        returns (uint256)
    {
        return wexToken.totalSupply();
    }

    function reserveObligation()
        public
        view
        returns (uint256)
    {
        return
            wexToken.totalSupply() *
            REWARD_PER_WEX;
    }

    function reserveCoverageValid()
        external
        view
        returns (bool)
    {
        return rewardReserve >=
            reserveObligation();
    }

    function contractBalance()
        external
        view
        returns (uint256)
    {
        return address(this).balance;
    }
}
