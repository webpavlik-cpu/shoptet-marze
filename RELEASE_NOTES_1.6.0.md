# Shoptet marže 1.6.0

Nová verze přidává přehlednou kontrolu 30denního odstupu podle kalendáře **Akce do**.

## Novinky

- `🏷️ Akce běží` pro akci končící dnes nebo v budoucnu,
- `❌ 30 dní: NE (X/30)` při odstupu kratším než 30 dní,
- `✅ 30 dní: OK` po uplynutí alespoň 30 dní,
- neutrální informace při nevyplněném nebo nerozpoznaném datu,
- tooltip s datem konce a přesným počtem dní,
- možnost změnit hranici pomocí `ACTION_COOLDOWN_DAYS`.

Kontrola pracuje pouze s hodnotou „Akce do“. Nemění ceny, neukládá formulář a nevyhodnocuje historii cen.
