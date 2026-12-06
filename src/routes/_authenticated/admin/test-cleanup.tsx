import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";

import { deleteTestAccounts, probeEnv } from "@/lib/testcleanup.functions";

// TEMPORARY admin page used once to remove the throwaway test accounts.
export const Route = createFileRoute("/_authenticated/admin/test-cleanup")({ component: TestCleanup });

type Probe = {
  hasUrl: boolean;
  hasPublishable: boolean;
  hasServiceRole: boolean;
  supabaseNames: string[];
  totalNames: number;
};

function TestCleanup() {
  const probe = useServerFn(probeEnv) as unknown as (opts: { data: Record<string, never> }) => Promise<Probe>;
  const run = useServerFn(deleteTestAccounts) as unknown as (opts: { data: Record<string, never> }) => Promise<{ removed: { email: string; id: string }[] }>;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  const go = async (which: "probe" | "delete") => {
    setBusy(true);
    try {
      const response = which === "probe" ? await probe({ data: {} }) : await run({ data: {} });
      setResult(JSON.stringify(response));
    } catch (error) {
      setResult("ERROR " + String((error as Error)?.message ?? error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 p-6">
      <h1 className="text-xl font-bold">Test account cleanup (temporary)</h1>
      <div className="flex gap-2">
        <button className="lux-pill" disabled={busy} onClick={() => void go("probe")}>Check env</button>
        <button className="lux-pill" disabled={busy} onClick={() => void go("delete")}>Delete test accounts</button>
      </div>
      <pre id="cleanup-result" className="whitespace-pre-wrap text-xs">{result}</pre>
    </div>
  );
}
