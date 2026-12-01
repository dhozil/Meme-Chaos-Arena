"""Seed the arena with the deployer's first meme.

Usage: python scripts/seed_meme.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from genlayer_py import create_account, create_client
from genlayer_py.chains import studionet

ROOT = Path(__file__).resolve().parents[1]
WALLET = Path(r"D:\Genlayer-project\wallet")
DEPLOYMENT = json.loads((ROOT / "deployment" / "deployment.json").read_text(encoding="utf-8"))
CONTRACT = DEPLOYMENT["contract"]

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


def load_key() -> str:
    for line in (WALLET / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("GENLAYER_DEV_KEY="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("GENLAYER_DEV_KEY missing")


def main() -> None:
    force = "--force" in sys.argv
    account = create_account(load_key())
    client = create_client(chain=studionet, account=account)
    if force:
        print("Skipping preflight meme count (--force).", flush=True)
    else:
        info = json.loads(client.read_contract(address=CONTRACT, function_name="get_token_info", args=[]))
        if int(info["meme_count"]) > 0:
            print(f"Arena already has {info['meme_count']} meme(s). Nothing to seed.")
            return

    print(f"Forge seed meme on {CONTRACT} ...", flush=True)
    tx = client.write_contract(
        address=CONTRACT,
        function_name="forge_meme",
        args=["a raccoon running a tiny hedge fund"],
        account=account,
        fees=FEE_OPTIONS,
    )
    print(f"tx: {tx}", flush=True)
    client.wait_for_transaction_receipt(tx, wait_until="finalized", interval=5000, retries=240)
    try:
        info = json.loads(client.read_contract(address=CONTRACT, function_name="get_token_info", args=[]))
        print(json.dumps(info, indent=2), flush=True)
        memes = client.read_contract(address=CONTRACT, function_name="get_memes", args=[0, 3])
        print(memes, flush=True)
    except Exception as error:
        print(f"Seed tx finalized; postflight read skipped: {error}", flush=True)


if __name__ == "__main__":
    main()
