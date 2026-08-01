# Bezpečnost

## Podporovaná verze

Bezpečnostní opravy jsou poskytovány pouze pro nejnovější vydanou verzi skriptu.

## Hlášení bezpečnostního problému

Citlivou zranitelnost nezveřejňujte jako veřejný GitHub Issue. Použijte soukromé hlášení zranitelnosti v záložce **Security** repozitáře, pokud je povolené, nebo kontakt uvedený vlastníkem repozitáře.

Do hlášení přidejte:

- dotčenou verzi,
- popis dopadu,
- postup reprodukce,
- případný návrh opravy.

Nikdy neposílejte skutečné přihlašovací údaje, cookies ani zákaznická data.

## Bezpečnostní model

Skript běží přímo v otevřené administraci Shoptetu s `@grant none`. Verze 1.5.0 neprovádí externí síťové požadavky a ukládá pouze uživatelská nastavení do `localStorage` aktuální domény.

Každé nové oprávnění, externí knihovna nebo síťový přenos musí být před přijetím změny zdůvodněn a popsán v dokumentaci.
