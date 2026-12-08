# Historie změn

Význam verzí odpovídá principům [Semantic Versioning](https://semver.org/): opravy zvyšují poslední číslo, nové zpětně kompatibilní funkce prostřední číslo a zásadní nekompatibilní změny první číslo.

## [1.8.0] – 2026-12-08

- Přehled slevy, marže po slevě a zisku bez DPH v záložce Ceník na detailu produktu.

## [1.7.0] – 2026-11-02

### Přidáno

- u CZK se sleva standardně zadává v celých procentech,
- akční cena v CZK se přednostně nastavuje jako celé číslo bez haléřů,
- skript vybírá nejbližší celou cenu, která zachová požadované procento zobrazené zákazníkům,
- při nemožnosti dosáhnout procenta celou částkou u velmi nízké ceny se automaticky použijí haléře,
- nastavení měny, desetinných míst a kroku slevy je dostupné v `COUNTRIES`.

## [1.6.4] – 2026-09-21

### Opraveno

- sleva se nyní zobrazuje stejným matematickým zaokrouhlením jako zákaznická část Shoptetu,
- hodnota `14,996 %` se zobrazí jako `15 %`, nikoli `14 %`,
- výpočet akční ceny znovu používá standardní zaokrouhlení na dvě desetinná místa (`116,365 → 116,37`).

## [1.6.3] – 2026-09-21

### Opraveno

- akční cena vypočtená ze slevy se zaokrouhluje dolů na dvě desetinná místa,
- zadaná sleva proto po cenovém zaokrouhlení neklesne těsně pod požadované procento,
- například 15 % z ceny 136,90 vytvoří akční cenu 116,36 místo 116,37, takže Shoptet zobrazí 15 %.

## [1.6.2] – 2026-09-21

### Opraveno

- editovatelné pole `🔥 %` už nesnižuje zadaných 15 % na 14 % po uložení nebo překreslení tabulky,
- pole používá běžné zaokrouhlení (`14,98 % → 15 %`), zatímco informační text nadále ukazuje celé procento podle Shoptetu (`14 %`).

## [1.6.1] – 2026-09-21

### Opraveno

- zobrazení vypočtené slevy nyní odpovídá Shoptetu a používá celé procento směrem dolů,
- přesná sleva zůstává dostupná v tooltipu; například `14,98 %` se zobrazí jako `14 %`.

## [1.6.0] – 2026-08-01

### Přidáno

- stav `🏷️ Akce běží` pro dnešní a budoucí datum „Akce do“,
- červená kontrola `❌ 30 dní: NE` včetně počtu uplynulých dní,
- zelená kontrola `✅ 30 dní: OK` po dosažení nastaveného odstupu,
- neutrální stav při prázdném nebo nerozpoznaném datu,
- konfigurovatelná hodnota `ACTION_COOLDOWN_DAYS`,
- automatická aktualizace stavu po změně kalendáře.

### Upřesnění

- kontrola vyhodnocuje pouze počet dní od hodnoty „Akce do“; nejde o kontrolu historie cen ani právní posouzení slevy.

## [1.5.0] – 2026-08-01

### Přidáno

- hromadné nastavení slevy pro produkty vybrané checkboxy Shoptetu,
- hromadné nastavení slevy pro všechny produkty na aktuální stránce,
- automatická a nezávislá detekce režimu DPH pro prodejní a nákupní cenu,
- čtení sazby DPH přímo ze sloupců tabulky,
- viditelná informace, že DPH cen je detekováno automaticky,
- podrobnosti o rozpoznaném režimu DPH v tooltipu marže,
- použití nastavení země jako zálohy při chybějícím údaji ve sloupci DPH.

### Změněno

- výpočet cílové běžné ceny nyní správně pracuje se všemi kombinacemi cen s DPH a bez DPH,
- popis a komentáře odpovídají automatické detekci DPH.

## [1.4.1] – 2026-08-01

### Změněno

- výběr produktů používá přímo standardní checkboxy Shoptetu,
- odstraněna vlastní výběrová políčka skriptu.

## [1.4.0] – 2026-08-01

### Přidáno

- zadání cílové marže,
- hromadný výpočet běžné ceny pro vybrané nebo všechny produkty,
- potvrzení před hromadnou změnou,
- uložení poslední cílové marže v prohlížeči.

## [1.3.1]

- výpočet marže, čistého zisku a přirážky,
- výpočet akční ceny ze slevy,
- kontrola neobvyklých marží,
- přepínání země a sazby DPH,
- možnost skrýt prvky přidané skriptem.
