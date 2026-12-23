import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/constants";
import { formatMoney, formatPercent } from "@/lib/format";
import { loadReport } from "@/lib/reports/load";

export const alt = "How much this team could save on LLM API costs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#10231c";
const MINT = "#cfe3d6";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const report = await loadReport((await params).id);
  const saving = report && !report.isMinimalSavings;
  const pct = report && report.baselineMonthly > 0 ? report.monthlySavings / report.baselineMonthly : 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: MINT, color: INK, padding: 64, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>{APP_NAME}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 36 }}>{saving ? "This team could save" : "LLM cost check"}</div>
          <div style={{ display: "flex", fontSize: 120, fontWeight: 800, letterSpacing: -4 }}>
            {saving ? `${formatMoney(report.monthlySavings)}/mo` : report ? "Already efficient" : "Find the waste"}
          </div>
          {report && (
            <div style={{ display: "flex", fontSize: 36, marginTop: 8 }}>
              {formatMoney(report.baselineMonthly)}/mo → {formatMoney(report.optimizedMonthly)}/mo
              {saving ? ` (${formatPercent(pct)} less)` : ""}
            </div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30 }}>
          <div style={{ display: "flex" }}>Model switches, routing, caching and batch pricing</div>
          <div style={{ display: "flex", background: INK, color: "white", padding: "14px 24px", fontWeight: 800 }}>
            Check your own stack →
          </div>
        </div>
      </div>
    ),
    size,
  );
}
