import { RetryButton } from "./RetryButton";

/** Shown when the Notion library can't be read ("Course closed"): the error, the usual fixes, and a reload button. */
export function SetupError({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="max-w-3xl">
      <h1 className="h1 mb-6">Course closed</h1>
      <p className="mb-2 font-bold text-danger">Couldn&rsquo;t load your Notion library</p>
      <p className="mb-6 border-2 border-border bg-well p-4 font-mono text-sm break-words text-text">{message}</p>
      <p className="mb-6 text-muted">
        Check <code className="font-mono text-sm text-text">.env.local</code> (see <code className="font-mono text-sm text-text">.env.example</code>):{" "}
        <code className="font-mono text-sm text-text">NOTION_TOKEN</code>, <code className="font-mono text-sm text-text">SHOWS_DATABASE_ID</code>,{" "}
        <code className="font-mono text-sm text-text">EPISODES_DATABASE_ID</code>, and that both databases are shared with your integration.
      </p>
      <RetryButton />
    </div>
  );
}
