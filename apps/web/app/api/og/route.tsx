import { getModelBySlug } from "@/lib/db/models"
import { getCurrentPricing } from "@/lib/db/pricing"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { ImageResponse } from "next/og"

export const runtime = "nodejs"

function formatPrice(n: number): string {
  return n < 1 ? `$${n.toFixed(2)}` : `$${Number.isInteger(n) ? n : n.toFixed(2)}`
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get("slug")

  // Default OG — site-level
  if (!slug) {
    return new ImageResponse(
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          fontFamily: "system-ui",
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 700, color: "#0a0a0a" }}>Model Atlas</div>
        <div style={{ fontSize: 28, color: "#555555", marginTop: 16 }}>
          The cited wiki for AI models
        </div>
      </div>,
      { width: 1200, height: 630 },
    )
  }

  const db = getDb() as unknown as AnyPgDb
  const model = await getModelBySlug(db, slug)

  if (!model) {
    return new Response("Not found", { status: 404 })
  }

  const pricing = await getCurrentPricing(db, model.id)

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#ffffff",
        padding: "60px 72px",
        fontFamily: "system-ui",
      }}
    >
      {/* Top: name + lab + status */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 24, color: "#555555" }}>{model.lab}</div>
        <div style={{ fontSize: 60, fontWeight: 700, color: "#0a0a0a" }}>{model.name}</div>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <div
            style={{
              fontSize: 18,
              color:
                model.status === "active"
                  ? "#008a2e"
                  : model.status === "deprecated"
                    ? "#b06000"
                    : "#555555",
              background: "rgba(0,0,0,0.05)",
              padding: "4px 14px",
              borderRadius: 20,
            }}
          >
            {model.status}
          </div>
          {model.apiModelId && (
            <div style={{ fontSize: 18, color: "#555555", fontFamily: "monospace" }}>
              {model.apiModelId}
            </div>
          )}
        </div>
      </div>

      {/* Spec stats */}
      <div style={{ display: "flex", gap: 56 }}>
        {pricing && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 44, fontWeight: 700, color: "#0a0a0a" }}>
              {formatPrice(Number(pricing.inputPerMtok))} /{" "}
              {formatPrice(Number(pricing.outputPerMtok))}
            </div>
            <div style={{ fontSize: 20, color: "#555555" }}>in / out per Mtok</div>
          </div>
        )}
        {model.contextWindow && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 44, fontWeight: 700, color: "#0a0a0a" }}>
              {(model.contextWindow / 1000).toFixed(0)}K
            </div>
            <div style={{ fontSize: 20, color: "#555555" }}>context window</div>
          </div>
        )}
      </div>

      {/* Branding */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 20, color: "#555555" }}>Every fact cited</div>
        <div style={{ fontSize: 20, color: "#0a0a0a", fontWeight: 600 }}>Model Atlas</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
