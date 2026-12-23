from datetime import date
from unittest.mock import patch

from src.infrastructure.adapters.moex_iss_client import MoexIssClient


def test_index_uses_candles_only_for_intraday_intervals() -> None:
    client = MoexIssClient()
    day = date(2023, 12, 27)
    try:
        with patch.object(client, "_get", return_value={}) as request:
            client.get_index_history("IMOEX", "SNDX", day, day, interval=60)
            url, params = request.call_args.args
            assert "/markets/index/boards/SNDX/securities/IMOEX/candles.json" in url
            assert params["interval"] == 60
            client.get_index_history("IMOEX", "SNDX", day, day)
            assert "/history/" in request.call_args.args[0]
    finally:
        client.close()
