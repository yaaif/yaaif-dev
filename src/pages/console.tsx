import BrowserOnly from '@docusaurus/BrowserOnly';
import Layout from '@theme/Layout';
import ApiConsole from '@site/src/components/ApiConsole';

export default function ConsolePage() {
  return (
    <Layout
      title="API Console"
      description="Test curated YAAIF REST, MCP, and A2A requests directly against your own platform installation."
      wrapperClassName="console-page"
    >
      <main>
        <BrowserOnly fallback={<p className="console-loading">Loading API console…</p>}>
          {() => <ApiConsole />}
        </BrowserOnly>
      </main>
    </Layout>
  );
}
