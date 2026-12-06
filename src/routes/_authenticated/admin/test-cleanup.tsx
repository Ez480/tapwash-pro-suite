import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";

import { deleteTestAccounts } from "@/lib/testcleanup.functions";

// TEMPORARY admin page used once to remove the throwaway test accounts.
export const Route = createFileRoute("/_authenticated/admin/test-cleanup")({ component: TestCleanup });

function TestCleanup() {
  const run = useServerFn(deleteTestAccounts) as unknown as (opts: { data: Record<string, never> }) => Promise<{ removed: { email: string; id: string }[] }>;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  const go = async () => {
    setBusy(true);
    try {
      const response = await run({ data: {} });
      setResult(JSON.stringify(response.removed));
    } catch (error) {
      setResult("ERROR " + String((error as Error)?.message ?? error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 p-6">
      <h1 className="text-xl font-bold">Test account cleanup (temporary)</h1>
      <button className="lux-pill" disabled={busy} onClick={() => void go()}>
        {busy ? "…" : "Delete test accounts"}
      </button>
      <pre id="cleanup-result" className="whitespace-pre-wrap text-xs">{result}</pre>
    </div>
  );
}
