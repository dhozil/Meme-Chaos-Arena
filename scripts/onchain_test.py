"""End-to-end Studionet test for MemeChaosArena.

Uses the keys in D:\\Genlayer-project\\wallet only. Never prints secrets.
Run with:  python scripts/onchain_test.py
"""

from __future__ import annotations

import json
import time
from pathlib import Path

from genlayer_py import create_account, create_client
from genlayer_py.chains import studionet
from genlayer_py.types.calldata import CalldataAddress

ROOT = Path(__file__).resolve().parents[1]
WALLET = Path(r"D:\Genlayer-project\wallet")
DEPLOYMENT = json.loads((ROOT / "deployment" / "deployment.json").read_text(encoding="utf-8"))
CONTRACT = DEPLOYMENT["contract"]
REPORT = ROOT / "deployment" / "onchain-test-report.json"

FEE_OPTIONS = {
    "distribution": {
        "leaderTimeunitsAllocation": "100",
        "validatorTimeunitsAllocation": "200",
        "appealRounds": "0",
        "executionBudgetPerRound": "200000000000000000",
        "executionConsumed": "0",
        "totalMessageFees": "0",
        "rotations": ["3"],
        "maxPriceGenPerTimeUnit": "2",
        "storageFeeMaxGasPrice": "300000000",
        "receiptFeeMaxGasPrice": "300000000",
    },
    "feeValue": "1000000000000000000",
}


def load_env() -> dict[str, str]:
    env: dict[str, str] = {}
    for line in (WALLET / ".env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.strip().startswith("#"):
            key, value = line.split("=", 1)
            env[key.strip()] = value.strip().strip('"').strip("'")
    for name in ("recipient", "seller"):
        data = json.loads((WALLET / f"{name}.json").read_text(encoding="utf-8"))
        env[name.upper() + "_KEY"] = data["privateKey"]
    return env


def main() -> None:
    env = load_env()
    deployer = create_account(env["GENLAYER_DEV_KEY"])
    player = create_account(env["RECIPIENT_KEY"])
    third = create_account(env["SELLER_KEY"])

    deployer_client = create_client(chain=studionet, account=deployer)
    player_client = create_client(chain=studionet, account=player)
    third_client = create_client(chain=studionet, account=third)

    report: dict = {
        "contract": CONTRACT,
        "network": "studionet",
        "accounts": {
            "deployer": deployer.address,
            "player": player.address,
            "third": third.address,
        },
        "steps": [],
        "transactions": [],
    }

    def record(name: str, value) -> None:
        print(f"[{name}] {json.dumps(value, default=str)[:1800]}", flush=True)
        report["steps"].append({"name": name, "value": value})

    def read(client, function: str, args: list | None = None):
        value = client.read_contract(address=CONTRACT, function_name=function, args=args or [])
        if isinstance(value, str):
            try:
                return json.loads(value)
            except Exception:
                return value
        return value

    def send(client, account, function: str, args: list, label: str):
        print(f"\n>>> {label}: {function}{args}", flush=True)
        tx = client.write_contract(
            address=CONTRACT,
            function_name=function,
            args=args,
            account=account,
            fees=FEE_OPTIONS,
        )
        print(f"    tx {tx}", flush=True)
        report["transactions"].append({"label": label, "tx": tx})
        receipt = client.wait_for_transaction_receipt(
            tx, wait_until="finalized", interval=5000, retries=240
        )
        status = receipt.get("status")
        status_name = receipt.get("status_name")
        execution = receipt.get("txExecutionResultName")
        result_name = receipt.get("result_name")
        print(
            f"    status={status} {status_name or ''} execution={execution or ''} result={result_name or ''}",
            flush=True,
        )
        report["transactions"][-1].update(
            {
                "status": status,
                "status_name": status_name,
                "execution": execution,
                "result_name": result_name,
            }
        )
        time.sleep(3)
        return receipt

    # 1. Token info and initial balances
    info = read(deployer_client, "get_token_info")
    record("token_info_initial", info)
    balances = {
        "deployer": str(read(deployer_client, "balance_of", [CalldataAddress(deployer.address)])),
        "player": str(read(deployer_client, "balance_of", [CalldataAddress(player.address)])),
    }
    record("balances_initial", balances)
    assert int(info["meme_count"]) >= 1, "run forge_meme first"

    # 2. Player forges a second meme (LLM consensus)
    send(
        player_client,
        player,
        "forge_meme",
        ["a pigeon who is a corporate lawyer and bills in breadcrumbs"],
        "forge_player_meme",
    )
    info = read(deployer_client, "get_token_info")
    record("token_info_after_forge", info)
    memes = read(deployer_client, "get_memes", [0, 10])
    record("memes_after_forge", memes)
    assert len(memes) >= 2, "second meme was not created"
    m1 = next((m for m in memes if m["creator"].lower() == deployer.address.lower()), None)
    m2 = next((m for m in memes if m["creator"].lower() == player.address.lower()), None)
    assert m1 and m2, "expected one meme per account"
    record("meme_ids", {"deployer_meme": m1["id"], "player_meme": m2["id"]})

    # 3. transfer
    send(deployer_client, deployer, "transfer", [CalldataAddress(player.address), 10], "transfer_10")
    record(
        "balances_after_transfer",
        {
            "deployer": str(read(deployer_client, "balance_of", [CalldataAddress(deployer.address)])),
            "player": str(read(deployer_client, "balance_of", [CalldataAddress(player.address)])),
        },
    )

    # 4. approve + transfer_from (player spends on deployer's behalf)
    send(deployer_client, deployer, "approve", [CalldataAddress(player.address), 50], "approve_50")
    allowance = read(deployer_client, "allowance", [CalldataAddress(deployer.address), CalldataAddress(player.address)])
    record("allowance_after_approve", str(allowance))
    assert int(allowance) == 50

    send(
        player_client,
        player,
        "transfer_from",
        [CalldataAddress(deployer.address), CalldataAddress(third.address), 5],
        "transfer_from_5",
    )
    record(
        "allowance_after_transfer_from",
        {
            "allowance": str(read(deployer_client, "allowance", [CalldataAddress(deployer.address), CalldataAddress(player.address)])),
            "third_balance": str(read(deployer_client, "balance_of", [CalldataAddress(third.address)])),
        },
    )

    # 5. tip_meme
    send(player_client, player, "tip_meme", [m1["id"], 7], "tip_meme_7")
    record(
        "meme_after_tip",
        read(deployer_client, "get_meme", [m1["id"]]),
    )

    # 6. burn
    supply_before = int(read(deployer_client, "get_token_info")["total_supply"])
    send(player_client, player, "burn", [3], "burn_3")
    info_after_burn = read(deployer_client, "get_token_info")
    record("token_info_after_burn", info_after_burn)
    assert int(info_after_burn["total_supply"]) == supply_before - 3

    # 7. battle (LLM judge, 5% burn)
    send(
        player_client,
        player,
        "approve",
        [CalldataAddress(CONTRACT), 20],
        "arm_arena_allowance",
    )
    allowance_before_battle = int(
        read(deployer_client, "allowance", [CalldataAddress(player.address), CalldataAddress(CONTRACT)])
    )
    record("arena_allowance", str(allowance_before_battle))
    assert allowance_before_battle == 20
    supply_before_battle = int(read(deployer_client, "get_token_info")["total_supply"])
    send(
        deployer_client,
        deployer,
        "battle",
        [m1["id"], m2["id"], 10],
        "battle_m1_vs_m2",
    )
    battles = read(deployer_client, "get_recent_battles", [5])
    record("battles", battles)
    assert len(battles) >= 1, "battle was not recorded"
    battle = battles[0]
    report["battle_id"] = battle["id"]
    allowance_after_battle = int(
        read(deployer_client, "allowance", [CalldataAddress(player.address), CalldataAddress(CONTRACT)])
    )
    record("arena_allowance_after_battle", str(allowance_after_battle))
    assert allowance_after_battle == allowance_before_battle - 10
    info_after_battle = read(deployer_client, "get_token_info")
    record("token_info_after_battle", info_after_battle)
    assert int(battle["burned"]) + int(battle["payout"]) == int(battle["pot"])
    assert int(info_after_battle["total_supply"]) == supply_before_battle - int(battle["burned"])
    balances_after_battle = {
        "deployer": int(read(deployer_client, "balance_of", [CalldataAddress(deployer.address)])),
        "player": int(read(deployer_client, "balance_of", [CalldataAddress(player.address)])),
        "third": int(read(deployer_client, "balance_of", [CalldataAddress(third.address)])),
    }
    record("balances_after_battle", balances_after_battle)
    assert sum(balances_after_battle.values()) == int(info_after_battle["total_supply"])

    # 8. Every read method
    record("get_meme_m1", read(deployer_client, "get_meme", [m1["id"]]))
    record("get_memes_0_5", read(deployer_client, "get_memes", [0, 5]))
    record(
        "get_memes_by_creator_deployer",
        read(deployer_client, "get_memes_by_creator", [CalldataAddress(deployer.address), 5]),
    )
    record("get_leaderboard", read(deployer_client, "get_leaderboard", [5]))
    record("get_battle", read(deployer_client, "get_battle", [battle["id"]]))
    record("get_recent_battles", read(deployer_client, "get_recent_battles", [5]))
    record("get_meme_count", read(deployer_client, "get_meme_count"))
    record("get_battle_count", read(deployer_client, "get_battle_count"))
    record("get_token_info_final", read(deployer_client, "get_token_info"))
    record("balance_of_deployer", str(read(deployer_client, "balance_of", [CalldataAddress(deployer.address)])))
    record("balance_of_player", str(read(deployer_client, "balance_of", [CalldataAddress(player.address)])))
    record("balance_of_third", str(read(deployer_client, "balance_of", [CalldataAddress(third.address)])))
    record(
        "allowance_owner_player",
        str(read(deployer_client, "allowance", [CalldataAddress(deployer.address), CalldataAddress(player.address)])),
    )
    record(
        "allowance_player_arena",
        str(read(deployer_client, "allowance", [CalldataAddress(player.address), CalldataAddress(CONTRACT)])),
    )

    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, indent=2, default=str), encoding="utf-8")
    print(f"\nReport written to {REPORT}", flush=True)
    print("ALL CHECKS PASSED", flush=True)


if __name__ == "__main__":
    main()
