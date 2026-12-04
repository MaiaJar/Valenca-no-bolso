# 0018. Telefones e endereços: curated from the Boletim's expediente

- Status: accepted (2026-12-03)

## Context
People look for the phone and address of the Prefeitura's offices, but the portal lists the secretarias without contacts. Every edition of the Boletim Oficial carries, on page 2, the official directory (expediente): central number, extensions, e-mails and addresses of each secretaria and subprefeitura, the Guarda, the Câmara and Previ. The health units are in a separate list published by the Prefeitura in June 2024.

## Decision
- `data/contacts.json` (contract `site/src/schemas/contacts.ts`) is curated by hand from those sources. Every group names its source, the date printed on the document and the day it was checked.
- Only institutions are listed, never the names of office holders: they change often and are not what people need.
- Lists that are old (health units, 2024) say so on the page and ask people to call before going.
- National emergency numbers (192, 193, 190, 199) are listed with a note instead of a link.
- Places without an official published contact (CRAS, Conselho Tutelar) are named as missing rather than filled from other sites.

## Consequences
- The expediente changes rarely; it is checked again when the weekly review sees a new edition (a future step can compare page 2 automatically).
- Phone links (`tel:`) let people call with one tap on the phone.
