# Jak přispět

Děkujeme za zájem o vylepšení skriptu.

## Hlášení chyby

Nejdříve ověřte, že používáte nejnovější verzi a že problém přetrvá po obnovení stránky. Poté založte nové hlášení pomocí šablony **Hlášení chyby**.

Přiložte zejména:

- verzi skriptu,
- prohlížeč a verzi Tampermonkey,
- doménovou koncovku e-shopu bez citlivých údajů,
- přesný postup vyvolání chyby,
- očekávané a skutečné chování,
- anonymizovaný HTML úsek problematického řádku, pokud se změnila struktura Shoptetu,
- snímek obrazovky bez zákaznických, cenově citlivých nebo jiných neveřejných údajů.

Nevkládejte přihlašovací údaje, cookies, osobní údaje zákazníků ani neveřejné obchodní informace.

## Návrh nové funkce

Popište konkrétní pracovní postup, současné chování a očekávaný přínos. Pokud změna ovlivňuje výpočet cen, přidejte alespoň jeden číselný příklad včetně režimu DPH.

## Úprava kódu

1. Vytvořte fork repozitáře a pracovní větev.
2. Upravujte soubor `shoptet-marze.user.js`.
3. Zachovejte čitelný JavaScript bez minifikace a obfuskace.
4. Nepřidávejte externí síťové požadavky ani nová oprávnění bez jasného důvodu a dokumentace.
5. Otestujte cenu s DPH i bez DPH a výběr jednoho i více produktů.
6. Aktualizujte `@version`, `README.md` a `CHANGELOG.md`, pokud to změna vyžaduje.
7. Otevřete pull request a popište provedené testy.

## Minimální kontrolní scénáře

- prodejní i nákupní cena včetně DPH,
- prodejní cena včetně DPH a nákupní bez DPH,
- prodejní cena bez DPH a nákupní včetně DPH,
- obě ceny bez DPH,
- ruční i hromadná sleva,
- cílová marže pro vybrané i všechny řádky,
- neplatná nebo prázdná nákupní cena,
- tabulka po stránkování nebo filtrování.
