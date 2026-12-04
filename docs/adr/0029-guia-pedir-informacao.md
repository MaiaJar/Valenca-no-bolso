# 0029. Guide: how to ask the Prefeitura for information

- Status: accepted (2026-12-04)

## Context
Much of what people want to know about the city is not published (municipal bus timetables, for one). The Lei de Acesso à Informação lets anyone ask, but few people know the channel, the deadlines or how to word a request. The site itself already uses this route (bus timetables, 02/12/2026).

## Decision
- A static page, `/pedir-informacao/`, listed under "Prefeitura e contas": check first what is already published, the two official channels (the e-SIC on the Portal da Transparência and the Ouvidoria in person), a request text with a copy button, short writing tips, and the deadlines and rights from Lei 12.527/2011 with their article numbers.
- Facts come only from the law (planalto.gov.br) and from the contact page of the Portal da Transparência; the page links both and says when they were checked.
- The page does not suggest topics to ask about and does not send anything for the visitor: it only explains the route.

## Consequences
- The address, hours and e-SIC link can change; the watcher does not follow them, so they are rechecked by hand when the page date gets old.
