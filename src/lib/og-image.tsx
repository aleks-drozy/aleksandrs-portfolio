import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import {
  OG_COLOURS as C,
  OG_FONTS,
  OG_MARGIN,
  OG_SIZE,
  OG_TYPE,
  type CaseCard,
  type HomeCard,
} from './og-copy'

// Draws the link preview images (O-01, O-02) from the text in og-copy.ts.
// next/og lays out with flexbox only, so every box that holds more than one
// child says display: flex. Every size and colour comes from og-copy.ts.

// The path is spelled out to the font folder so the build traces only that
// folder (OG_FONT_DIR in og-copy.ts names the same one).
async function fonts() {
  return Promise.all(
    OG_FONTS.map(async (f) => ({
      name: f.name,
      weight: f.weight,
      style: 'normal' as const,
      data: await readFile(path.join(process.cwd(), 'node_modules', 'geist', 'dist', 'fonts', f.file)),
    })),
  )
}

const SANS = 'Geist'
const MONO = 'Geist Mono'

// The site's marker, a cobalt square, never a dash: 6 px on the page, 12 px
// here so it still shows when a card is drawn 552 px wide.
const marker = { width: 12, height: 12, background: C.cobalt, flexShrink: 0 } as const

const frame = {
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  padding: OG_MARGIN,
  background: C.paper,
  color: C.ink,
  fontFamily: SANS,
} as const

export async function renderHomeCard(card: HomeCard): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: OG_TYPE.name, fontWeight: 600, lineHeight: 1.05, letterSpacing: '-0.02em' }}>{card.name}</div>
          <div style={{ marginTop: 16, fontSize: OG_TYPE.identity, color: C.cobalt, lineHeight: 1.2 }}>{card.identity}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', borderTop: `2px solid ${C.hair}`, paddingTop: 28 }}>
          {card.facts.map((fact) => (
            <div key={fact} style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ ...marker, marginRight: 20 }} />
              <div style={{ fontSize: OG_TYPE.text, color: C.ink2, lineHeight: 1.3 }}>{fact}</div>
            </div>
          ))}
          <div style={{ marginTop: 14, fontFamily: MONO, fontSize: OG_TYPE.text, color: C.ink3, lineHeight: 1.2 }}>{card.address}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  )
}

export async function renderCaseCard(card: CaseCard): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ ...marker, marginRight: 16 }} />
            <div style={{ fontFamily: MONO, fontSize: OG_TYPE.text, color: C.cobalt, lineHeight: 1.2 }}>{card.eyebrow}</div>
          </div>
          <div style={{ marginTop: 24, fontSize: OG_TYPE.title, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-0.02em' }}>{card.title}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {card.figure && (
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap' }}>
              <div style={{ fontSize: OG_TYPE.figure, fontWeight: 600, color: C.cobalt, lineHeight: 1.1, marginRight: 24 }}>{card.figure.value}</div>
              <div style={{ fontSize: OG_TYPE.text, color: C.ink2, lineHeight: 1.3 }}>{card.figure.label}</div>
            </div>
          )}
          {card.status && (
            <div style={{ marginTop: card.figure ? 12 : 0, fontSize: OG_TYPE.text, color: C.ink2, lineHeight: 1.3 }}>{card.status}</div>
          )}
          <div
            style={{
              marginTop: 28,
              paddingTop: 24,
              borderTop: `2px solid ${C.hair}`,
              fontSize: OG_TYPE.text,
              color: C.ink3,
              lineHeight: 1.2,
            }}
          >
            {card.byline}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  )
}
