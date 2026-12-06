# 0043. A phone sheet to print

- Status: accepted (2026-12-06)

## Context
Many people who would most need the emergency numbers and their health unit's phone are not the ones who open a website when something happens: older people, people who share one phone in the house. A sheet on the fridge reaches them.

## Decision
- `/telefones/imprimir/` is one A4 page with large type: the national emergency numbers and the Guarda, the Pronto Socorro Municipal, "Meu posto de saúde", the Prefeitura's central line and city services, and how to get the Defesa Civil rain alerts by SMS. Everything comes from `data/contacts.json`, with the latest check date of the sources used printed at the bottom.
- The health unit is chosen on screen. It starts with the unit of the saved neighbourhood (`vnb:bairro`, read only) and can be left blank to be written by hand. The choice is not stored.
- The pharmacy on duty changes every day, so the sheet has a QR code to the pharmacy page instead of a name. A second QR code leads to the site.
- QR codes are drawn at build time with the `qrcode` package (MIT) as inline SVG: no image service, nothing loaded from outside.
- The sheet is shown as paper on screen, so what you see is what prints. Print styles hide the header, footer and controls. A link on "Telefones e endereços" leads to it.

## Consequences
- When a number changes in `contacts.json`, the sheet changes with it, but sheets already printed do not; the footer says where the current version is.
