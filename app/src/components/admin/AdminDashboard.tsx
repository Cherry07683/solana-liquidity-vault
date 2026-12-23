import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8787";

type Action = "swap" | "open" | "collect" | "close" | "sync";

type Props = {
  inMarket: boolean;
  positionOpen: boolean;
  pairSet: boolean;
};

export function AdminDashboard({
  inMarket,
  positionOpen,
  pairSet
}: Props) {
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("30");
  const [message, setMessage] = useState("");
  const [signature, setSignature] = useState("");

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${API}/health`);
        setOnline(res.ok);
      } catch {
        setOnline(false);
      }
    };

    void check();
    const timer = setInterval(check, 5000);
    return () => clearInterval(timer);
  }, []);

  async function execute(action: Action) {
    setBusy(true);
    setSignature("");
    setMessage("Review and confirm the operation in the admin terminal.");

    try {
      const response = await fetch(`${API}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ action, amount })
      });

      const result = await response.json();

      setMessage(
        result.message || result.error || "Unknown response"
      );

      if (result.signature) {
        setSignature(result.signature);
      }
    } catch {
      setMessage(
        "Connection interrupted. Check the admin terminal before retrying."
      );
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || !online || !pairSet;

  return (
    <section className="card admin-dashboard">
      <h2>Administrator Dashboard</h2>

      <div className="admin-badges">
        <span>DEVNET</span>
        <span>{online ? "Server online" : "Server offline"}</span>
        <span>{inMarket ? "In Market" : "Normal mode"}</span>
      </div>

      <p className="muted small">
        Local administrator operations. Every transaction
        requires manual approval in the admin terminal.
      </p>

      <div className="admin-grid">
        <div className="admin-action">
          <h3>Swap TOKEN_A → TOKEN_B</h3>
          <p>Exchange vault assets through Raydium CLMM.</p>

          <input
            type="number"
            min="0.000001"
            step="0.000001"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            disabled={busy}
            aria-label="Amount in TOKEN_A"
          />

          <button
            disabled={
              disabled || positionOpen ||
              !Number.isFinite(Number(amount)) ||
              Number(amount) <= 0
            }
            onClick={() => execute("swap")}
          >
            Swap TOKEN_A
          </button>
        </div>

        <div className="admin-action">
          <h3>Open Position</h3>
          <p>Provide liquidy within the 0.8–1.25 price range.</p>
          <button
            disabled={disabled || positionOpen || !inMarket}
            onClick={() => execute("open")}
          >
            Open Position
          </button>
        </div>

        <div className="admin-action">
          <h3>Collect Fees</h3>
          <p>Collect accumulated Raydium trading fees.</p>
          <button
            disabled={disabled || !positionOpen}
            onClick={() => execute("collect")}
          >
            Collect Fees
          </button>
        </div>

        <div className="admin-action">
          <h3>Close Position</h3>
          <p>Return position liquidity to the vault.</p>
          <button
            disabled={disabled || !positionOpen}
            onClick={() => execute("close")}
          >
            Close Position
          </button>
        </div>

        <div className="admin-action admin-wide">
          <h3>Sync Vault</h3>
          <p>
            Convert TOKEN_B back into TOKEN_A and restore
            deposits and withdrawals.
          </p>
          <button
            disabled={disabled || positionOpen || !inMarket}
            onClick={() => execute("sync")}
          >
            Sync Vault
          </button>
        </div>
      </div>

      {message && (
        <div className="admin-message" role="status">
          {message}

          {signature && (
            <p>
              <a
                href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
              >
                View transaction in Solana Explorer
              </a>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
