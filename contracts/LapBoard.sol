// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title LapBoard
/// @notice Public best-lap leaderboard for a browser racing game.
/// @dev Times are self-reported by players and are not verified onchain.
contract LapBoard {
    uint32 public constant MIN_LAP_MS = 18000;
    uint32 public constant MAX_LAP_MS = 600000;

    /// @notice Best accepted time in milliseconds; zero means no accepted submission.
    mapping(address => uint32) public bestLapMs;

    /// @notice Players in order of their first accepted submission.
    address[] public players;

    error LapTooShort(uint32 lapMs);
    error LapTooLong(uint32 lapMs);
    error NotAnImprovement(uint32 lapMs, uint32 previousMs);

    event LapSubmitted(address indexed player, uint32 lapMs, uint32 previousMs);

    /// @notice Submit a self-reported lap time, which is not verified onchain.
    /// @param lapMs Lap duration in milliseconds; must be within bounds and a strict improvement.
    function submitLap(uint32 lapMs) external {
        if (lapMs < MIN_LAP_MS) revert LapTooShort(lapMs);
        if (lapMs > MAX_LAP_MS) revert LapTooLong(lapMs);

        uint32 previousMs = bestLapMs[msg.sender];
        if (previousMs != 0 && previousMs <= lapMs) {
            revert NotAnImprovement(lapMs, previousMs);
        }

        bestLapMs[msg.sender] = lapMs;
        if (previousMs == 0) {
            players.push(msg.sender);
        }

        emit LapSubmitted(msg.sender, lapMs, previousMs);
    }

    /// @notice Return the number of players with an accepted submission.
    function playerCount() external view returns (uint256) {
        return players.length;
    }

    /// @notice Return players and their best times in first-submission order, not lap-time order.
    /// @dev Times are self-reported by players and are not verified onchain.
    /// @param offset Starting index; an index at or beyond the end returns empty arrays.
    /// @param limit Maximum number of entries, clamped to the remaining players.
    /// @return addrs Player addresses for this page.
    /// @return times Corresponding best lap times in milliseconds.
    function getPlayers(uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory addrs, uint32[] memory times)
    {
        uint256 length = players.length;
        if (offset >= length) {
            return (new address[](0), new uint32[](0));
        }

        uint256 remaining = length - offset;
        uint256 count = limit < remaining ? limit : remaining;
        addrs = new address[](count);
        times = new uint32[](count);

        for (uint256 i = 0; i < count; ++i) {
            address player = players[offset + i];
            addrs[i] = player;
            times[i] = bestLapMs[player];
        }
    }
}
