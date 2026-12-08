# Shoptet administrace – marže podle země

Tampermonkey userscript pro stránku **Shoptet administrace → Produkty → Ceny** (`/admin/ceny`). Doplňuje výpočet marže, čistého zisku, přirážky a slevy. Umí také hromadně dopočítat běžnou cenu podle cílové marže nebo akční cenu podle zadané slevy.

Aktuální verze: **1.8.0**  
Instalační soubor: [`shoptet-marze.user.js`](shoptet-marze.user.js)

## Rychlá instalace

### [🚀 Nainstalovat skript do Tampermonkey](https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js)

Nemáte ještě Tampermonkey? [Nainstalujte rozšíření z oficiální stránky](https://www.tampermonkey.net/) a potom znovu použijte tlačítko výše.

> Neoficiální doplněk, který není součástí společnosti Shoptet. Před hromadným uložením vždy zkontrolujte několik vypočtených cen. Skript ceny do formuláře vyplní, ale sám je neukládá.

## Co skript umí

- zobrazuje marži a čistý zisk pod běžnou cenou,
- zobrazuje slevu a marži pod akční cenou,
- dopočítává procento slevy při ruční změně akční ceny,
- přidává pole `🔥 %` pro výpočet akční ceny z běžné ceny,
- hromadně nastavuje běžnou cenu podle cílové marže,
- hromadně nastavuje slevu a akční cenu,
- používá standardní výběrové checkboxy Shoptetu,
- kontroluje chybějící, krajní a statisticky neobvyklé marže,
- u data „Akce do“ ukazuje, zda akce běží a zda od jejího konce uplynulo 30 dní,
- automaticky rozpoznává, zda jsou prodejní a nákupní ceny s DPH nebo bez DPH,
- samostatně čte sazbu DPH pro prodejní a nákupní cenu,
- umožňuje skrýt všechny prvky přidané skriptem.

## Instalace

### Instalace ze souboru

1. Nainstalujte do prohlížeče rozšíření [Tampermonkey](https://www.tampermonkey.net/).
2. Otevřete Tampermonkey a zvolte vytvoření nového skriptu.
3. Odstraňte předvyplněný obsah editoru.
4. Vložte celý obsah souboru `shoptet-marze.user.js`.
5. Uložte skript.
6. Otevřete nebo obnovte stránku `/admin/ceny` ve své administraci Shoptetu.

### Instalace z veřejného odkazu

Pokud je soubor zveřejněn na Greasy Fork nebo na přímé adrese končící `.user.js`, uživatel otevře instalační odkaz a Tampermonkey nabídne instalaci. Před potvrzením je vhodné zkontrolovat název, verzi, oprávnění a zdrojový kód.

## Běžné použití

### Sleva a marže v detailu produktu

V detailu produktu (`/admin/produkty-detail/`) otevřete záložku **Ceník**. Pod akční cenou se zobrazí sleva proti poli **Cena** v procentech a penězích a vedle ní marže po slevě v procentech a zisk bez DPH. Přehled se přepočítá při změně cen nebo DPH. Úspora je ve stejném režimu DPH jako prodejní cena, zisk počítá prodejní i nákupní cenu bez DPH.

Přehled vychází z aktuálních hodnot formuláře a zaškrtnutí akční ceny.

Po načtení stránky `/admin/ceny` se v pravém dolním rohu objeví ovládací panel. Výpočty pod cenami se aktualizují při ručních změnách i po překreslení tabulky Shoptetem.

### Marže a zisk u jednoho produktu

Pod běžnou cenou se zobrazí:

- marže v procentech,
- čistý zisk bez DPH.

Po najetí myší se zobrazí podrobnosti:

- rozpoznaný režim DPH prodejní ceny,
- rozpoznaný režim DPH nákupní ceny,
- obě ceny přepočtené bez DPH,
- čistý zisk,
- marže,
- přirážka.

### Ruční nastavení slevy u jednoho produktu

1. Do pole `🔥 %` u akční ceny napište například `20`.
2. Skript vypočítá akční cenu jako běžnou cenu sníženou o 20 %.
3. Pod akční cenou zobrazí skutečnou slevu a výslednou marži.

Při ručním přepsání akční ceny skript dopočítá procento slevy zpět do pole `🔥 %`.

Sleva se stejně jako v zákaznické části Shoptetu zobrazuje jako matematicky zaokrouhlené celé procento. Přesná hodnota `14,996 %` se tedy zobrazí jako `15 %`. Přesný výpočet zůstává dostupný po najetí myší na výsledek.

U měn nastavených na dvě desetinná místa se akční cena standardně zaokrouhluje na haléře nebo centy. Například 15 % z ceny 136,90 je matematicky 116,365 a při dvou desetinných místech se zapíše 116,37. Skutečná sleva 14,996 % se zákazníkům zobrazí jako 15 %.

### Celé akční ceny pro CZK

U českého ceníku (`CZK`) skript standardně používá celá procenta a akční cenu bez haléřů. Z nejbližších celých částek vybere tu, která je nejblíže přesnému výpočtu a zároveň se zákazníkům zobrazí jako požadovaná sleva.

Příklad:

```text
Běžná cena: 136,90 Kč
Požadovaná sleva: 15 %
Přesná akční cena: 116,365 Kč
Nastavená akční cena: 116 Kč
Skutečná sleva: přibližně 15,27 %
Zobrazená sleva: 15 %
```

U velmi nízké ceny nemusí existovat žádná celá částka odpovídající požadovanému procentu. V takovém případě skript ponechá dvě desetinná místa, protože správné zobrazení slevy má přednost před celočíselnou cenou. U PLN a EUR se nadále používají dvě desetinná místa.

### Hromadné nastavení běžné ceny podle marže

1. Do pole **Cílová marže** napište například `50`.
2. Pro práci jen s některými produkty je označte běžnými checkboxy Shoptetu v prvním sloupci.
3. Klikněte na **Na vybrané**, nebo použijte **Na všechny** pro všechny produkty na aktuální stránce.
4. Potvrďte souhrnnou otázku.
5. Zkontrolujte nové běžné ceny.
6. Teprve potom použijte standardní tlačítko **Uložit** v Shoptetu.

Příklad: nákupní cena bez DPH je 500 Kč a cílová marže 50 %. Potřebná prodejní cena bez DPH je 1 000 Kč. Pokud je prodejní sloupec vedený včetně 21 % DPH, skript do něj vyplní 1 210 Kč.

### Hromadné nastavení slevy

1. Do pole **Sleva** napište například `20`.
2. Označte produkty standardními checkboxy Shoptetu.
3. Klikněte na **Na vybrané**, nebo použijte **Na všechny**.
4. Skript vyplní pole `🔥 %` v cílových řádcích a z něj dopočítá akční ceny.
5. Zkontrolujte výsledky a změny uložte standardním tlačítkem Shoptetu.

Hromadná akce přeskočí řádky bez platné výchozí ceny a na konci oznámí jejich počet.

### Kontrola marží

Tlačítko **Zkontrolovat marže** zpracuje pouze produkty načtené na aktuální stránce tabulky. Výsledky rozdělí na běžné a akční ceny. Kliknutím na upozornění se stránka posune k příslušnému produktu.

Kontrola hledá:

- neplatnou nebo chybějící cenu,
- zápornou marži,
- marži pod nastaveným minimem,
- marži nad nastaveným maximem,
- výraznou odchylku od typické marže ostatních produktů.

### Kontrola 30 dní od skončení akce

Skript čte datum ve sloupci **Akce do** a přímo pod kalendářem zobrazuje:

- `🏷️ Akce běží` – datum „Akce do“ je dnes nebo v budoucnu,
- `❌ 30 dní: NE (X/30)` – od skončení akce uplynulo méně než 30 dní,
- `✅ 30 dní: OK` – od skončení akce uplynulo alespoň 30 dní,
- `⚪ 30 dní: —` – datum „Akce do“ není vyplněné,
- `⚠️ Datum nelze přečíst` – hodnota není v podporovaném formátu.

Po najetí myší se zobrazí datum konce a přesný počet uplynulých dní. Kontrola je provozní pomůcka založená pouze na kalendáři „Akce do“. Nekontroluje historii cen ani sama neurčuje právní správnost prezentované slevy.

## Jak se počítají ceny a marže

Nejprve se obě ceny nezávisle převedou na hodnoty bez DPH. Režim prodejní ceny nemusí být stejný jako režim nákupní ceny.

Pokud je cena ve sloupci uvedená včetně DPH:

```text
cena bez DPH = zadaná cena / (1 + sazba DPH / 100)
```

Pokud je uvedená bez DPH, použije se přímo zadaná hodnota.

Následné výpočty:

```text
čistý zisk = prodejní cena bez DPH − nákupní cena bez DPH
marže (%) = čistý zisk / prodejní cena bez DPH × 100
přirážka (%) = čistý zisk / nákupní cena bez DPH × 100
sleva (%) = (běžná cena − akční cena) / běžná cena × 100
```

Výpočet běžné ceny z cílové marže:

```text
prodejní cena bez DPH = nákupní cena bez DPH / (1 − cílová marže / 100)
```

Výsledek se následně převede do režimu prodejního sloupce: pokud Shoptet očekává cenu včetně DPH, daň se přičte; při režimu bez DPH zůstane čistá cena.

## Automatická detekce DPH

Skript čte u každého řádku dva samostatné sloupce **DPH**:

1. DPH pro běžnou a akční prodejní cenu,
2. DPH pro nákupní cenu.

Rozpoznává texty ve tvaru například:

```text
včetně 21%
bez 21%
včetně 12%
bez 0%
```

Z každého sloupce získá:

- zda zadaná cena obsahuje DPH,
- číselnou sazbu DPH.

Pokud Shoptet text sloupce změní nebo údaj chybí, skript použije záložní sazbu země nastavenou v panelu. V detailním tooltipu je taková hodnota označena textem **záložní nastavení**.

## Nastavení v kódu

Všechna hlavní nastavení jsou na začátku souboru.

### Země a záložní sazby DPH – `COUNTRIES`

```javascript
const COUNTRIES = {
  CZ: { label: 'Česko',    vat: 21, locale: 'cs-CZ', currency: 'CZK', actionPriceDecimals: 0, discountStep: 1 },
  PL: { label: 'Polsko',   vat: 23, locale: 'pl-PL', currency: 'PLN', actionPriceDecimals: 2, discountStep: 0.1 },
  DE: { label: 'Německo',  vat: 19, locale: 'de-DE', currency: 'EUR', actionPriceDecimals: 2, discountStep: 0.1 },
  AT: { label: 'Rakousko', vat: 20, locale: 'de-AT', currency: 'EUR', actionPriceDecimals: 2, discountStep: 0.1 },
};
```

- klíč `CZ`, `PL`, `DE` nebo `AT` je interní kód země,
- `label` je název zobrazovaný v panelu,
- `vat` je záložní sazba DPH v procentech,
- `locale` určuje místní formát zobrazení čísel.
- `currency` určuje měnu cen,
- `actionPriceDecimals` nastavuje preferovaný počet desetinných míst akční ceny,
- `discountStep` nastavuje krok zadávané slevy; hodnota `1` znamená celá procenta.

Tyto sazby se použijí jen tehdy, když skript nedokáže sazbu a režim zjistit přímo ze sloupce DPH. Před zveřejněním a po legislativních změnách sazby ověřte podle aktuálních pravidel dané země.

Přidání další země:

```javascript
SK: { label: 'Slovensko', vat: 23, locale: 'sk-SK', currency: 'EUR', actionPriceDecimals: 2, discountStep: 0.1 },
```

Uvedená hodnota je pouze příklad struktury; skutečnou aktuální sazbu je nutné ověřit.

### Domény a dostupné země – `DOMAIN_RULES`

```javascript
const DOMAIN_RULES = [
  { suffix: '.cz', label: 'CZ e-shop', defaultCountry: 'CZ', countries: ['CZ'] },
  { suffix: '.pl', label: 'PL e-shop', defaultCountry: 'PL', countries: ['PL'] },
  { suffix: '.at', label: 'AT/DE e-shop', defaultCountry: 'AT', countries: ['AT', 'DE'] },
];
```

- `suffix` určuje koncovku domény,
- `label` je název skupiny v panelu,
- `defaultCountry` je výchozí záložní země,
- `countries` určuje, mezi kterými záložními zeměmi lze přepínat.

Příklad pro doménu `.sk`:

```javascript
{ suffix: '.sk', label: 'SK e-shop', defaultCountry: 'SK', countries: ['SK'] },
```

Pokud žádné pravidlo doméně neodpovídá, skript nabídne všechny země z `COUNTRIES` a jako výchozí použije `CZ`.

### Limity kontroly marží – `MARGIN_CHECK`

```javascript
const MARGIN_CHECK = {
  lowMargin: 15,
  highMargin: 90,
  outlierMultiplier: 3,
  minDeviationPoints: 10,
};
```

#### `lowMargin`

Pevná dolní hranice. Každá marže nižší než tato hodnota vytvoří upozornění. Záporná marže je upozorněna vždy.

Příklad: `lowMargin: 20` upozorní na marže pod 20 %.

#### `highMargin`

Pevná horní hranice. Každá vyšší marže vytvoří upozornění. Je užitečná například pro odhalení chybně zadané velmi nízké nákupní ceny.

Příklad: `highMargin: 85` upozorní na marže nad 85 %.

#### `outlierMultiplier`

Koeficient citlivosti statistické kontroly:

- nižší hodnota znamená více upozornění,
- vyšší hodnota znamená méně upozornění,
- výchozí `3` je spíše umírněné nastavení,
- přibližně `2` je citlivější,
- přibližně `4` až `5` je tolerantnější.

Skript používá medián a MAD, tedy robustní statistiku méně citlivou na několik extrémních produktů. V kódu se objevuje koeficient `1.4826`; ten převádí MAD na robustní obdobu směrodatné odchylky. Běžně se nemění. Pro ladění citlivosti používejte `outlierMultiplier`.

#### `minDeviationPoints`

Minimální odchylka od typické marže v procentních bodech, pod kterou se statistické rozdíly ignorují. Hodnota `10` znamená, že například rozdíl mezi typickou marží 40 % a marží 34 % sám o sobě statistické upozornění nevytvoří.

Statistický limit je:

```text
maximum(minDeviationPoints, outlierMultiplier × 1,4826 × MAD)
```

Pevné hranice `lowMargin` a `highMargin` platí nezávisle na statistickém limitu.

### Výchozí cílová marže a sleva

Výchozí hodnoty jsou definované zde:

```javascript
let targetMargin = parsePrice(localStorage.getItem(TARGET_MARGIN_KEY)) ?? 50;
let targetDiscount = parsePrice(localStorage.getItem(TARGET_DISCOUNT_KEY)) ?? 20;
```

Čísla za `??` jsou první výchozí hodnoty. Po použití si skript poslední zadanou hodnotu pamatuje samostatně pro každou doménu v `localStorage` prohlížeče.

### Délka kontrolního odstupu po akci

Výchozí hranice je na začátku skriptu:

```javascript
const ACTION_COOLDOWN_DAYS = 30;
```

Změnou čísla lze nastavit jiný počet kalendářních dní. Stav `OK` se zobrazí v okamžiku, kdy od data „Akce do“ uplyne alespoň tento počet dní.

### Stránky, na kterých skript běží – `@match`

```javascript
// @match        *://*/admin/ceny*
```

Toto široké pravidlo umožňuje použití na Shoptet administracích s různými vlastními doménami. Pokud chcete skript omezit jen na konkrétní e-shop, použijte přesnou doménu, například:

```javascript
// @match        https://www.example.cz/admin/ceny*
```

## Co skript ukládá

Skript používá pouze místní úložiště prohlížeče (`localStorage`) a pamatuje si:

- zvolenou záložní zemi,
- stav zobrazení nebo skrytí panelu,
- poslední cílovou marži,
- poslední hromadnou slevu.

Data jsou oddělená podle domény e-shopu. Skript nemá vlastní server, neodesílá data třetí straně a v metadatech používá `@grant none`.

## Důležitá omezení

- Hromadné akce pracují pouze s produkty na aktuálně načtené stránce tabulky.
- Skript automaticky nekliká na tlačítko Uložit.
- Výsledek se při zápisu zaokrouhluje nejvýše na dvě desetinná místa.
- Výpočty předpokládají, že nákupní a prodejní cena jsou ve stejné měně.
- Automatická detekce závisí na současné struktuře tabulky a textech `včetně` nebo `bez` ve sloupcích DPH.
- Shoptet může strukturu administrace změnit. Po větší aktualizaci je vhodné otestovat jeden produkt před hromadnou akcí.
- Kontrola anomálií je pomůcka, nikoli účetní nebo daňová kontrola.

## Doporučený postup před hromadnou změnou

1. Nastavte cílovou hodnotu nejprve na jednom produktu.
2. V tooltipu ověřte správnou detekci DPH.
3. Ručně přepočítejte jeden příklad.
4. Vyzkoušejte malou skupinu vybraných produktů.
5. Až potom použijte akci na všechny produkty stránky.
6. Před uložením zkontrolujte výsledné ceny a počet přeskočených řádků.

## Řešení problémů

### Panel se nezobrazuje

- zkontrolujte, že je skript v Tampermonkey zapnutý,
- ověřte, že jste na adrese obsahující `/admin/ceny`,
- obnovte stránku,
- zkontrolujte pravidlo `@match`.

### „Nejdříve vyberte alespoň jeden produkt“

Použijte standardní checkbox Shoptetu v prvním sloupci řádku. Skript nepřidává vlastní výběrová políčka. Lze použít také hromadný checkbox v záhlaví tabulky.

### Marže nevypadá správně

Najeďte myší na výsledek a zkontrolujte:

- režim prodejní ceny,
- sazbu prodejní DPH,
- režim nákupní ceny,
- sazbu nákupní DPH,
- ceny přepočtené bez DPH.

Pokud tooltip uvádí **záložní nastavení**, skript nenašel očekávaný text ve sloupci DPH. Zkontrolujte HTML tabulky a funkce `parseTaxCell` a `getRowTaxSettings`.

### Cena se změnila, ale po obnovení je původní

Skript pouze vyplňuje formulář. Pro trvalý zápis musíte použít standardní tlačítko Uložit v administraci Shoptetu.

## Bezplatné zveřejnění pro ostatní

### Varianta A – Greasy Fork (nejjednodušší pro běžné uživatele)

[Greasy Fork](https://greasyfork.org/) je katalog userscriptů s instalační stránkou, historií verzí a aktualizacemi přes správce userscriptů.

1. Vytvořte si účet na Greasy Fork.
2. Zvolte zveřejnění nového skriptu.
3. Vložte celý, čitelný a neminifikovaný zdrojový kód.
4. Vyplňte český název, popis, návod a informace o autorovi.
5. Zvolte licenci.
6. Po publikaci sdílejte veřejnou stránku skriptu; uživatel na ní klikne na instalační tlačítko.
7. Při další verzi zvyšte `@version` a publikujte aktualizovaný kód.

Před zveřejněním si přečtěte [pravidla Greasy Fork](https://greasyfork.org/en/help/code-rules). Vyžadují mimo jiné srozumitelný popis funkcí a čitelný, neobfuskovaný kód. Hlavní funkčnost musí být obsažená přímo ve zveřejněném skriptu.

### Varianta B – veřejný repozitář GitHub

GitHub je vhodný pro zdrojový kód, dokumentaci, historii změn a hlášení chyb.

Doporučená struktura:

```text
shoptet-marze/
├── README.md
├── LICENSE
└── shoptet-marze.user.js
```

Pro veřejné vydání doporučujeme skript přejmenovat na jednoduchý stabilní název `shoptet-marze.user.js`; verzi ponechte v metadatu `@version`, nikoli v názvu veřejného instalačního souboru.

Do metadata bloku lze doplnit:

```javascript
// @author       webpavlik-cpu
// @license      MIT
// @homepageURL  https://github.com/webpavlik-cpu/shoptet-marze
// @supportURL   https://github.com/webpavlik-cpu/shoptet-marze/issues
// @updateURL    https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
// @downloadURL  https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
```

Adresy odpovídají repozitáři `webpavlik-cpu/shoptet-marze`. Tampermonkey podle své [dokumentace k `@updateURL` a `@downloadURL`](https://www.tampermonkey.net/documentation.php?locale=en&q=update_url) vyžaduje pro kontrolu aktualizací také platné a zvyšované `@version`.

Základní postup:

1. vytvořte bezplatný veřejný repozitář,
2. nahrajte skript, tento `README.md` a zvolenou licenci,
3. používejte stále stejný název instalačního souboru,
4. sdílejte odkaz na repozitář a přímý instalační odkaz,
5. při každém vydání zvyšte `@version`.

### Volitelná informační stránka přes GitHub Pages

Pokud chcete samostatnou webovou stránku s popisem a tlačítkem Instalovat, lze zdarma použít [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). U účtu GitHub Free je Pages dostupné pro veřejné repozitáře. V nastavení repozitáře otevřete **Settings → Pages**, zvolte publikování z větve a jako zdroj kořen repozitáře nebo složku `/docs`.

GitHub Pages je vhodné jako prezentační stránka. Samotný `.user.js` soubor může zůstat v repozitáři a aktualizace mohou používat jeho stabilní raw adresu.

## Verze a aktualizace

Při každé veřejné změně upravte metadata:

```javascript
// @version      1.5.1
```

Doporučené značení:

- poslední číslo: oprava chyby, například `1.5.0` → `1.5.1`,
- prostřední číslo: nová zpětně kompatibilní funkce, například `1.5.1` → `1.6.0`,
- první číslo: zásadní změna chování nebo nekompatibilní verze.

Ve veřejném projektu je vhodné vést také stručný `CHANGELOG.md`.

## Licence a odpovědnost

Před zveřejněním zvolte licenci. Pro otevřený projekt lze použít například MIT licenci, pokud chcete ostatním dovolit používání, úpravy a další šíření při zachování autorského oznámení. Licenci zvolte podle vlastních požadavků a přidejte její úplný text do souboru `LICENSE` i metadata `@license`.

Doporučené upozornění pro uživatele:

> Tento skript je neoficiální pomůcka. Autor neodpovídá za nesprávně vypočtené nebo uložené ceny, daňové nastavení ani změny v administraci Shoptetu. Před uložením vždy ověřte výsledky. Skript není daňovým ani účetním poradenstvím.

## Soukromí a bezpečnost

Verze 1.7.0:

- nepoužívá externí knihovny,
- neprovádí síťové požadavky,
- neposílá ceny ani jiné údaje mimo stránku,
- používá `@grant none`,
- ukládá pouze několik uživatelských nastavení lokálně v prohlížeči.

Při úpravách zachovejte toto chování nebo případné nové přenosy dat a oprávnění jasně zveřejněte v popisu skriptu.
