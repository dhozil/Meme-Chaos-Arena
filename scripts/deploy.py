"""Deploy MemeChaosArena to GenLayer Studionet with the project wallet.

Usage: python scripts/deploy.py
Reads D:\\Genlayer-project\\wallet\\.env and writes deployment/deployment.json
plus frontend/.env.local.
"""

from __future__ import annotations

import json
from pathlib import Path

from genlayer_py import create_account, create_client
from genlayer_py.chains import studionet

ROOT = Path(__file__).resolve().parents[1]
WALLET = Path(r"D:\Genlayer-project\wallet")
DEPLOYMENT = ROOT / "deployment" / "deployment.json"

FEE_OPTIONS = {
    "distribution": {
        "leaderTimeunitsAllocation": "100",
        "validatorTimeunitsAllocation": "200",
        "appealRounds": "0",
        "executionBudgetPerRound": "25000000000000000",
        "executionConsumed": "0",
        "totalMessageFees": "0",
        "rotations": ["3"],
        "maxPriceGenPerTimeUnit": "2",
        "storageFeeMaxGasPrice": "300000000",
        "receiptFeeMaxGasPrice": "300000000",
    },
    "feeValue": "100000000000010352",
}


def load_private_key() -> str:
    for line in (WALLET / ".env").read_text(encoding="utf-8").splitlines():
        if line.startswith("GENLAYER_DEV_KEY="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("GENLAYER_DEV_KEY not found in wallet/.env")


def main() -> None:
    account = create_account(load_private_key())
    client = create_client(chain=studionet, account=account)
    code = (ROOT / "contracts" / "MemeChaosArena.py").read_text(encoding="utf-8")

    print(f"Deploying MemeChaosArena from {account.address} ...", flush=True)
    tx = client.deploy_contract(
        code=code,
        account=account,
        args=["Meme Chaos Arena", "CHAOS"],
        fees=FEE_OPTIONS,
    )
    print(f"tx: {tx}", flush=True)
    receipt = client.wait_for_transaction_receipt(
        tx, wait_until="finalized", interval=5000, retries=180
    )

    address = (
        receipt.get("contract_address")
        or receipt.get("data", {}).get("contract_address")
        or receipt.get("tx_data_decoded", {}).get("contract_address")
    )
    if not address:
        raise RuntimeError(f"deployment receipt has no contract address: {receipt}")

    info = client.read_contract(
        address=address, function_name="get_token_info", args=[]
    )
    if isinstance(info, str):
        info = json.loads(info)
    print(f"contract: {address}", flush=True)
    print(f"info: {info}", flush=True)

    DEPLOYMENT.parent.mkdir(parents=True, exist_ok=True)
    DEPLOYMENT.write_text(
        json.dumps(
            {
                "network": "studionet",
                "chain_id": 61999,
                "contract": address,
                "deployer": account.address,
                "tx": str(tx),
                "name": info["name"],
                "symbol": info["symbol"],
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    (ROOT / "frontend" / ".env.local").write_text(
        f"VITE_CONTRACT_ADDRESS={address}\n"
        "VITE_GENLAYER_NETWORK=studionet\n"
        "VITE_GENLAYER_RPC_URL=https://studio.genlayer.com/api\n",
        encoding="utf-8",
    )
    print(f"wrote {DEPLOYMENT}", flush=True)


if __name__ == "__main__":
    main()
