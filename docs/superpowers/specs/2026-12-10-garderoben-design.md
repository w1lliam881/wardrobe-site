# Garderoben – första versionen (kortdesign)

Godkänd av användaren 2026-12-10.

## Syfte
En personlig garderobsapp (privat, gratis) som ska kännas som ett modearkiv, inte ett lagersystem.
Första steget: bygga färdigt sidan **Garderoben** för att se och känna på designen innan resten byggs.

## Sammanhang (från samtalet)
- Huvudenhet: iPhone (PWA senare). Windows-dator (16 GB RAM, ingen GPU) är bara på vid användning.
- Svenska, SEK. Under 50 plagg, fotade liggande (flat lay). Användaren loggar dagligen vad hen bär.
- Designriktning: "Arkiv & etikett" – kraftpapper-toner, stämplar, hängetiketter, mono-typsnitt, heritage.
- Användaren ser resultatet via skärmdumpar (mobil + dator).

## Mål
- Garderoben: rutnät, sök, filter, sortering, lägg till/redigera med foto, detaljvy, "Bar idag", sammanfattning.
- Datamodell förberedd för senare synk (UUID, `updatedAt`, `deletedAt`).

## Icke-mål (nu)
AI, bakgrundsborttagning, server/synk, övriga sektioner (Studio, Radar, Board, Stylisten, Insikter).

## Anti-mål
Generisk SaaS-dashboard, steril minimalism, för många färger, kopia av någon befintlig sajt.

## Tillvägagångssätt
| Alternativ | Avvägning |
|---|---|
| **A. Hemmaserver + telefonen som full kopia** (vald riktning för helheten) | Privat, gratis; synk när datorn är på. |
| B. Synk via gratis molndatabas | Alltid synk, men data hos tredje part. |
| C. Bara telefon | Enklast, men ingen backup/AI-server. |

För denna första sida byggs bara klientdelen (fungerar fristående och passar in i A).

## Teknik (Claudes val)
React + TypeScript + Vite, Tailwind med egna tokens, Dexie (IndexedDB). Bilder komprimeras i webbläsaren
till WebP (max ~1600 px) plus miniatyr. Typsnitt med OFL-licens (lokalt paketerade via @fontsource).

## Sidan
- Huvud: "Garderoben" + stämpelrad (antal plagg, inköpsvärde, andrahandsvärde).
- Rutnät av plagg som hängetiketter: foto, katalognummer "No. 007", märke, modell, kategoristämpel; lätt asymmetri.
- Sök (fritext), filterchips (kategori, färg, passform, skick), sortering (senast tillagd, märke, pris, mest buren).
- Lägg till/redigera-panel: foto, märke, modell, kategori, storlek, färg, passform, skick, inköpspris,
  andrahandsvärde, inköpsdatum, taggar, anteckningar.
- Detaljvy: stort foto, specifikationsetikett, redigera, ta bort (med bekräftelse), "Bar idag",
  antal användningar och kostnad per användning.
- Navigering med övriga sektioner markerade "kommer snart".
- ~12 exempelplagg med enkla SVG-silhuetter (kan raderas).

## Lämnat åt byggaren
Exakta färgvärden, typsnitt, mikrointeraktioner, komponentuppdelning.
