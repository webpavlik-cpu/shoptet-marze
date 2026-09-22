# Zveřejnění repozitáře na GitHubu

Tento adresář je připravený jako obsah samostatného veřejného GitHub repozitáře.

## Doporučené údaje repozitáře

**Název repozitáře:** `shoptet-marze`

**Krátký popis repozitáře:**

```text
Tampermonkey userscript pro výpočet marže a zisku v administraci Shoptetu, automatickou detekci DPH a hromadné nastavení běžných i akčních cen.
```

**Doporučená témata (Topics):**

```text
shoptet
tampermonkey
userscript
ecommerce
margin
vat
pricing
javascript
czech
```

## 1. Vytvoření repozitáře

1. Na GitHubu klikněte na **New repository**.
2. Zadejte název `shoptet-marze`.
3. Použijte výše uvedený krátký popis.
4. Nastavte viditelnost **Public**.
5. Nepřidávejte další README, `.gitignore` ani licenci, protože jsou už připravené v tomto balíčku.
6. Vytvořte repozitář.

## 2. Adresy v userscriptu

Metadata jsou již připravena pro účet `webpavlik-cpu` a repozitář `shoptet-marze`:

```javascript
// @homepageURL  https://github.com/webpavlik-cpu/shoptet-marze
// @supportURL   https://github.com/webpavlik-cpu/shoptet-marze/issues
// @updateURL    https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
// @downloadURL  https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
```

Pokud použijete doporučený název repozitáře a větev `main`, není potřeba nic měnit. Při jiném názvu repozitáře nebo větve upravte všechny čtyři adresy.

## 3. Nahrání souborů

Nahrajte celý obsah tohoto adresáře do kořene repozitáře, včetně skrytého adresáře `.github`.

```text
shoptet-marze/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── config.yml
│   │   └── feature_request.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── .gitattributes
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── GITHUB_SETUP.md
├── LICENSE
├── README.md
├── RELEASE_NOTES_1.5.0.md
├── RELEASE_NOTES_1.6.0.md
├── RELEASE_NOTES_1.6.1.md
├── RELEASE_NOTES_1.6.2.md
├── RELEASE_NOTES_1.6.3.md
├── RELEASE_NOTES_1.6.4.md
├── SECURITY.md
└── shoptet-marze.user.js
```

## 4. Nastavení repozitáře

Po prvním nahrání:

1. u části **About** klikněte na ozubené kolečko,
2. vložte popis a Topics z tohoto dokumentu,
3. zapněte **Issues** v **Settings → General → Features**,
4. volitelně zapněte soukromé hlášení zranitelností v nastavení zabezpečení,
5. nastavte výchozí větev `main`, pokud už tak není nastavená.

## 5. Ověření instalačního odkazu

Přímá adresa bude:

```text
https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
```

1. Otevřete ji v prohlížeči s aktivním Tampermonkey.
2. Ověřte, že Tampermonkey nabídne instalaci verze 1.6.4.
3. Nainstalujte ji na testovacím profilu.
4. Ověřte načtení na `/admin/ceny` a jeden výpočet před zveřejněním odkazu ostatním.

## 6. Instalační odkaz v README

Odkaz je již přidaný na začátku `README.md`:

```markdown
## Rychlá instalace

[Nainstalovat skript](https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js)
```

## 7. První GitHub Release

1. Otevřete **Releases → Draft a new release**.
2. Vytvořte tag `v1.6.4` z větve `main`.
3. Název vydání nastavte na `Shoptet marže 1.6.4`.
4. Vložte obsah souboru `RELEASE_NOTES_1.6.4.md`.
5. Instalační URL ponechte stabilní na větvi `main`.
6. Vydání publikujte.

## 8. Další aktualizace

Při každé změně:

1. upravte kód,
2. zvyšte `@version`,
3. aktualizujte `CHANGELOG.md`,
4. zkontrolujte syntaxi a základní výpočty,
5. změny nahrajte do stejného souboru `shoptet-marze.user.js`,
6. vytvořte odpovídající tag a GitHub Release.

Neměňte název instalačního souboru mezi verzemi. Tampermonkey porovnává `@version` z adresy `@updateURL` a při nalezení vyšší verze stáhne kód z `@downloadURL`.

## 9. Volitelné zveřejnění na Greasy Fork

Stejný čitelný zdrojový kód lze publikovat také na Greasy Fork. Na stránku GitHub repozitáře pak můžete přidat druhý instalační odkaz. Udržujte stejné číslo verze v obou zdrojích.

## Kontrola před zveřejněním

- [ ] Repozitář se jmenuje `webpavlik-cpu/shoptet-marze` a výchozí větev je `main`.
- [ ] `@version` odpovídá vydání.
- [ ] Raw instalační odkaz funguje.
- [ ] Skript byl otestován na jednom produktu.
- [ ] Byla ověřena cena s DPH i bez DPH.
- [ ] README neobsahuje citlivé údaje ani skutečné ceny z obchodu.
- [ ] Issues a šablony fungují.
- [ ] Licence odpovídá záměru autora.
